import { Router } from 'express'
import { z } from 'zod'
import { Sale } from '../db/models.js'
import { getClientRow, getProductRow, getSaleById, listSales, nextStoreReference } from '../db/queries.js'
import { validate } from '../middleware/validate.js'
import { asyncHandler, badRequest, notFound } from '../utils/http.js'
import { createId } from '../utils/ids.js'
import { nowIso } from '../utils/dates.js'
import { paymentStatus, roundTnd } from '../utils/money.js'
import { inTransaction } from '../db/transaction.js'
import { applyStockChange } from '../utils/stock.js'
import { tenantFilter, withStore } from '../tenant.js'

const router = Router()

const saleSchema = z.object({
  clientId: z.string().optional().nullable(),
  clientName: z.string().optional(),
  paid: z.number().nonnegative().optional(),
  amountReceived: z.number().nonnegative().optional(),
  paymentMethod: z.enum(['cash', 'card', 'transfer', 'other']).optional(),
  discount: z.number().nonnegative().optional(),
  notes: z.string().optional().nullable(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        qty: z.number().int().positive(),
        price: z.number().nonnegative().optional(),
        discount: z.number().nonnegative().optional(),
      }),
    )
    .min(1),
})

function lineTotal(item) {
  return roundTnd(item.qty * item.price - (item.discount || 0))
}

router.get('/', asyncHandler(async (_req, res) => res.json(await listSales())))

router.get(
  '/recent',
  asyncHandler(async (req, res) => {
    const limit = Math.min(Number(req.query.limit) || 6, 50)
    res.json((await listSales()).filter((sale) => !sale.cancelled).slice(0, limit))
  }),
)

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const sale = await getSaleById(req.params.id)
    if (!sale) throw notFound('Vente introuvable')
    res.json(sale)
  }),
)

router.post(
  '/',
  validate(saleSchema),
  asyncHandler(async (req, res) => {
    const saleId = await inTransaction(async () => {
      const client = req.body.clientId ? await getClientRow(req.body.clientId) : null
      if (req.body.clientId && !client) throw notFound('Client introuvable')
      const clientName = client?.name || req.body.clientName || ''

      const preparedItems = []
      for (const item of req.body.items) {
        const product = await getProductRow(item.productId)
        if (!product) throw notFound(`Produit introuvable: ${item.productId}`)
        if (product.active === false) throw badRequest(`Produit désactivé: ${product.name}`, 'PRODUCT_INACTIVE')
        if (product.imei && item.qty !== 1) {
          throw badRequest(`Un produit IMEI se vend à l’unité: ${product.name}`, 'IMEI_QUANTITY')
        }
        if (product.quantity < item.qty) {
          throw badRequest(`Stock insuffisant pour ${product.name}`, 'INSUFFICIENT_STOCK')
        }
        const price = item.price ?? product.salePrice
        const discount = roundTnd(item.discount || 0)
        if (discount > roundTnd(price * item.qty)) {
          throw badRequest(`Remise trop élevée pour ${product.name}`, 'DISCOUNT_TOO_HIGH')
        }
        preparedItems.push({
          product,
          qty: item.qty,
          price,
          discount,
          cost: product.purchasePrice,
        })
      }

      const subtotal = roundTnd(preparedItems.reduce((sum, item) => sum + lineTotal(item), 0))
      const discount = roundTnd(req.body.discount || 0)
      if (discount > subtotal) throw badRequest('La remise globale dépasse le sous-total.', 'DISCOUNT_TOO_HIGH')
      const total = roundTnd(subtotal - discount)
      const cost = roundTnd(preparedItems.reduce((sum, item) => sum + item.cost * item.qty, 0))
      const amountReceived = roundTnd(req.body.amountReceived ?? req.body.paid ?? total)
      const paid = roundTnd(Math.min(amountReceived, total))
      const changeDue = roundTnd(Math.max(0, amountReceived - paid))
      const remaining = roundTnd(total - paid)
      if (remaining > 0 && !client) {
        throw badRequest('Un client est obligatoire pour un reste dû.', 'CLIENT_REQUIRED')
      }

      const id = createId('v')
      const reference = await nextStoreReference(Sale, 'VT')
      const stamp = nowIso()
      const paymentMethod = req.body.paymentMethod || 'cash'

      await Sale.create(withStore({
        _id: id,
        reference,
        clientId: client?._id || null,
        clientName,
        date: stamp,
        subtotal,
        discount,
        total,
        cost,
        paid,
        amountReceived,
        changeDue,
        paymentMethod,
        status: paymentStatus(total, paid),
        notes: req.body.notes || null,
        cancelled: false,
        items: preparedItems.map((item) => ({
          productId: item.product._id,
          name: item.product.name,
          qty: item.qty,
          price: item.price,
          discount: item.discount,
          cost: item.cost,
        })),
        payments: paid
          ? [{ amount: paid, method: paymentMethod, date: stamp, note: '' }]
          : [],
      }))

      for (const item of preparedItems) {
        const fresh = await getProductRow(item.product._id)
        await applyStockChange({
          product: fresh,
          delta: -item.qty,
          type: 'out',
          reason: 'sale',
          documentRef: reference,
          source: 'sale',
        })
      }
      return id
    })

    res.status(201).json(await getSaleById(saleId))
  }),
)

router.patch(
  '/:id/payment',
  validate(
    z.object({
      paid: z.number().nonnegative(),
      paymentMethod: z.enum(['cash', 'card', 'transfer', 'other']).optional(),
      note: z.string().optional().nullable(),
    }),
  ),
  asyncHandler(async (req, res) => {
    const current = await Sale.findOne(tenantFilter({ _id: req.params.id })).lean()
    if (!current) throw notFound('Vente introuvable')
    if (current.cancelled) throw badRequest('Cette vente est annulée.', 'SALE_CANCELLED')

    const paid = roundTnd(req.body.paid)
    if (paid > current.total) throw badRequest('Le paiement dépasse le total.', 'PAYMENT_TOO_HIGH')
    const previousPaid = roundTnd(current.paid || 0)
    const delta = roundTnd(paid - previousPaid)
    const payments = [...(current.payments || [])]
    if (delta > 0) {
      payments.push({
        amount: delta,
        method: req.body.paymentMethod || current.paymentMethod || 'cash',
        date: nowIso(),
        note: req.body.note || '',
      })
    }

    await Sale.findOneAndUpdate(tenantFilter({ _id: current._id }), {
      paid,
      status: paymentStatus(current.total, paid),
      paymentMethod: req.body.paymentMethod || current.paymentMethod || 'cash',
      payments,
    })
    res.json(await getSaleById(current._id))
  }),
)

router.patch(
  '/:id/cancel',
  validate(z.object({ reason: z.string().min(1) })),
  asyncHandler(async (req, res) => {
    await inTransaction(async () => {
      const current = await Sale.findOne(tenantFilter({ _id: req.params.id })).lean()
      if (!current) throw notFound('Vente introuvable')
      if (current.cancelled) throw badRequest('Cette vente est déjà annulée.', 'SALE_CANCELLED')

      for (const item of current.items || []) {
        const product = await getProductRow(item.productId)
        if (!product) throw notFound(`Produit introuvable: ${item.productId}`)
        await applyStockChange({
          product,
          delta: item.qty,
          type: 'in',
          reason: 'sale_cancel',
          documentRef: current.reference,
          note: req.body.reason,
          source: 'sale',
        })
      }

      await Sale.findOneAndUpdate(tenantFilter({ _id: current._id }), {
        cancelled: true,
        cancelReason: req.body.reason,
        cancelledAt: nowIso(),
        status: 'cancelled',
      })
    })
    res.json(await getSaleById(req.params.id))
  }),
)

export default router
