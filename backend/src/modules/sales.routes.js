import { Router } from 'express'
import { z } from 'zod'
import { Product, Sale, StockMovement } from '../db/models.js'
import { getClientRow, getProductRow, getSaleById, listSales } from '../db/queries.js'
import { validate } from '../middleware/validate.js'
import { asyncHandler, badRequest, notFound } from '../utils/http.js'
import { createId, nextReference } from '../utils/ids.js'
import { nowIso } from '../utils/dates.js'
import { paymentStatus, roundTnd } from '../utils/money.js'

const router = Router()

const saleSchema = z.object({
  clientId: z.string().optional().nullable(),
  clientName: z.string().optional(),
  paid: z.number().nonnegative().optional(),
  notes: z.string().optional().nullable(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        qty: z.number().int().positive(),
        price: z.number().nonnegative().optional(),
      }),
    )
    .min(1),
})

router.get('/', asyncHandler(async (_req, res) => res.json(await listSales())))

router.get(
  '/recent',
  asyncHandler(async (req, res) => {
    const limit = Math.min(Number(req.query.limit) || 6, 50)
    res.json((await listSales()).slice(0, limit))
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
    const client = req.body.clientId ? await getClientRow(req.body.clientId) : null
    const clientName = client?.name || req.body.clientName
    if (!clientName) throw badRequest('Le client est obligatoire')

    const preparedItems = []
    for (const item of req.body.items) {
      const product = await getProductRow(item.productId)
      if (!product) throw notFound(`Produit introuvable: ${item.productId}`)
      if (product.quantity < item.qty) {
        throw badRequest(`Stock insuffisant pour ${product.name}`, 'INSUFFICIENT_STOCK')
      }
      preparedItems.push({
        product,
        qty: item.qty,
        price: item.price ?? product.salePrice,
        cost: product.purchasePrice,
      })
    }

    const total = roundTnd(preparedItems.reduce((sum, item) => sum + item.price * item.qty, 0))
    const cost = roundTnd(preparedItems.reduce((sum, item) => sum + item.cost * item.qty, 0))
    const paid = roundTnd(req.body.paid ?? total)
    const id = createId('v')
    const reference = nextReference('VT', await Sale.countDocuments())
    const stamp = nowIso()

    await Sale.create({
      _id: id,
      reference,
      clientId: client?._id || null,
      clientName,
      date: stamp,
      total,
      cost,
      paid,
      status: paymentStatus(total, paid),
      notes: req.body.notes || null,
      items: preparedItems.map((item) => ({
        productId: item.product._id,
        name: item.product.name,
        qty: item.qty,
        price: item.price,
        cost: item.cost,
      })),
    })

    for (const item of preparedItems) {
      await Product.findByIdAndUpdate(item.product._id, { $inc: { quantity: -item.qty } })
      await StockMovement.create({
        _id: createId('mv'),
        productId: item.product._id,
        type: 'out',
        quantity: -item.qty,
        reason: 'sale',
        reference,
      })
    }

    res.status(201).json(await getSaleById(id))
  }),
)

router.patch(
  '/:id/payment',
  validate(z.object({ paid: z.number().nonnegative() })),
  asyncHandler(async (req, res) => {
    const sale = await getSaleById(req.params.id)
    if (!sale) throw notFound('Vente introuvable')
    const paid = roundTnd(req.body.paid)
    await Sale.findByIdAndUpdate(sale.id, { paid, status: paymentStatus(sale.total, paid) })
    res.json(await getSaleById(sale.id))
  }),
)

export default router
