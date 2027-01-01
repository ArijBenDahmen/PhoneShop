import { Router } from 'express'
import { z } from 'zod'
import { Product, Sale } from '../db/models.js'
import { getClientRow, getProductRow, getSaleById, listSales, nextStoreReference } from '../db/queries.js'
import { validate } from '../middleware/validate.js'
import { asyncHandler, badRequest, forbidden, notFound } from '../utils/http.js'
import { createId } from '../utils/ids.js'
import { nowIso } from '../utils/dates.js'
import { resolveClient } from '../utils/clientContact.js'
import { paymentStatus, roundTnd } from '../utils/money.js'
import { inTransaction } from '../db/transaction.js'
import { applyStockChange } from '../utils/stock.js'
import { tenantFilter, withStore } from '../tenant.js'
import { isImeiTracked, normalizeImei, productImeis } from '../utils/imei.js'
import { requireOwner } from '../middleware/auth.js'
import { isOwner, publicSale } from '../utils/permissions.js'

const router = Router()

const saleSchema = z.object({
  clientId: z.string().optional().nullable(),
  clientName: z.string().optional(),
  clientPhone: z.string().optional(),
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
        imeis: z.array(z.string()).optional(),
      }),
    )
    .min(1),
})

function lineTotal(item) {
  return roundTnd(item.qty * item.price - (item.discount || 0))
}

router.get('/', asyncHandler(async (req, res) => {
  res.json((await listSales()).map((sale) => publicSale(sale, req.user)))
}))

router.get(
  '/recent',
  asyncHandler(async (req, res) => {
    const limit = Math.min(Number(req.query.limit) || 6, 50)
    res.json((await listSales()).filter((sale) => !sale.cancelled).slice(0, limit).map((sale) => publicSale(sale, req.user)))
  }),
)

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const sale = await getSaleById(req.params.id)
    if (!sale) throw notFound('Vente introuvable')
    if (sale.clientId && !sale.cancelled && sale.remainingDue > 0) {
      const client = await getClientRow(sale.clientId)
      sale.clientPhone = client?.phone || ''
    }
    res.json(publicSale(sale, req.user))
  }),
)

router.post(
  '/',
  validate(saleSchema),
  asyncHandler(async (req, res) => {
    const saleId = await inTransaction(async () => {
      const client = req.body.clientId ? await getClientRow(req.body.clientId) : null
      if (req.body.clientId && !client) throw notFound('Client introuvable')

      const preparedItems = []
      for (const item of req.body.items) {
        const product = await getProductRow(item.productId)
        if (!product) throw notFound(`Produit introuvable: ${item.productId}`)
        if (product.active === false) throw badRequest(`Produit désactivé: ${product.name}`, 'PRODUCT_INACTIVE')
        const availableImeis = productImeis(product)
        let soldImeis = []
        if (isImeiTracked(product)) {
          const requested = (item.imeis || []).map(normalizeImei).filter(Boolean)
          if (requested.length) {
            if (requested.length !== item.qty) {
              throw badRequest(`Indiquez l’IMEI de chaque unité: ${product.name}`, 'IMEI_REQUIRED')
            }
            if (requested.some((imei) => !availableImeis.includes(imei))) {
              throw badRequest(`IMEI indisponible pour ${product.name}`, 'IMEI_UNAVAILABLE')
            }
            soldImeis = requested
          } else if (item.qty === 1 && availableImeis.length >= 1) {
            soldImeis = [availableImeis[0]]
          } else if (item.qty !== 1) {
            throw badRequest(`Un produit IMEI se vend à l’unité: ${product.name}`, 'IMEI_QUANTITY')
          }
        }
        if (product.quantity < item.qty) {
          throw badRequest(`Stock insuffisant pour ${product.name}`, 'INSUFFICIENT_STOCK')
        }
        const catalogPrice = roundTnd(product.salePrice)
        const requestedPrice = item.price == null ? catalogPrice : roundTnd(item.price)
        const requestedDiscount = roundTnd(item.discount || 0)
        if (!isOwner(req.user) && (requestedPrice !== catalogPrice || requestedDiscount > 0)) {
          throw forbidden('Seul le propriétaire peut modifier le prix ou appliquer une remise.', 'OWNER_REQUIRED')
        }
        const price = isOwner(req.user) ? requestedPrice : catalogPrice
        const discount = isOwner(req.user) ? requestedDiscount : 0
        if (discount > roundTnd(price * item.qty)) {
          throw badRequest(`Remise trop élevée pour ${product.name}`, 'DISCOUNT_TOO_HIGH')
        }
        preparedItems.push({
          product,
          qty: item.qty,
          price,
          discount,
          cost: product.purchasePrice,
          imeis: soldImeis,
        })
      }

      const subtotal = roundTnd(preparedItems.reduce((sum, item) => sum + lineTotal(item), 0))
      const requestedGlobalDiscount = roundTnd(req.body.discount || 0)
      if (!isOwner(req.user) && requestedGlobalDiscount > 0) {
        throw forbidden('Seul le propriétaire peut modifier le prix ou appliquer une remise.', 'OWNER_REQUIRED')
      }
      const discount = isOwner(req.user) ? requestedGlobalDiscount : 0
      if (discount > subtotal) throw badRequest('La remise globale dépasse le sous-total.', 'DISCOUNT_TOO_HIGH')
      const total = roundTnd(subtotal - discount)
      const cost = roundTnd(preparedItems.reduce((sum, item) => sum + item.cost * item.qty, 0))
      const amountReceived = roundTnd(req.body.amountReceived ?? req.body.paid ?? total)
      const paid = roundTnd(Math.min(amountReceived, total))
      const changeDue = roundTnd(Math.max(0, amountReceived - paid))
      const remaining = roundTnd(total - paid)
      let contact = { clientId: client?._id || null, clientName: client?.name || req.body.clientName || '' }
      if (remaining > 0 && !client) {
        if (!req.body.clientPhone) throw badRequest('Un client est obligatoire pour un reste dû.', 'CLIENT_REQUIRED')
        contact = await resolveClient(req.body)
      }

      const id = createId('v')
      const reference = await nextStoreReference(Sale, 'VT')
      const stamp = nowIso()
      const paymentMethod = req.body.paymentMethod || 'cash'

      await Sale.create(withStore({
        _id: id,
        reference,
        ...contact,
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
          imeis: item.imeis || [],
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
        if (item.imeis?.length) {
          const left = productImeis(fresh).filter((imei) => !item.imeis.includes(imei))
          await Product.findOneAndUpdate(tenantFilter({ _id: item.product._id }), {
            imeis: left,
            imei: left[0] || '',
            imeiTracked: true,
          })
        }
      }
      return id
    })

    res.status(201).json(publicSale(await getSaleById(saleId), req.user))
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
    res.json(publicSale(await getSaleById(current._id), req.user))
  }),
)

router.patch(
  '/:id/cancel',
  requireOwner,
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
        if (item.imeis?.length) {
          const restored = [...new Set([...productImeis(product), ...item.imeis])]
          await Product.findOneAndUpdate(tenantFilter({ _id: product._id }), {
            imeis: restored,
            imei: restored[0] || '',
            imeiTracked: true,
          })
        }
      }

      await Sale.findOneAndUpdate(tenantFilter({ _id: current._id }), {
        cancelled: true,
        cancelReason: req.body.reason,
        cancelledAt: nowIso(),
        status: 'cancelled',
      })
    })
    res.json(publicSale(await getSaleById(req.params.id), req.user))
  }),
)

export default router
