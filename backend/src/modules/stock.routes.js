import { Router } from 'express'
import { z } from 'zod'
import { Product, StockMovement } from '../db/models.js'
import { mapProduct, mapStockMovement } from '../db/mappers.js'
import { getProductRow, listProducts } from '../db/queries.js'
import { validate } from '../middleware/validate.js'
import { asyncHandler, badRequest, notFound } from '../utils/http.js'
import { createId } from '../utils/ids.js'
import { stockStatus } from '../utils/money.js'

const router = Router()

const adjustSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int(),
  type: z.enum(['in', 'out', 'adjust']).default('adjust'),
  reason: z.string().optional(),
})

router.get('/', asyncHandler(async (_req, res) => res.json(await listProducts())))

router.get(
  '/alerts',
  asyncHandler(async (_req, res) => {
    res.json((await listProducts()).filter((product) => stockStatus(product) !== 'ok'))
  }),
)

router.get(
  '/movements',
  asyncHandler(async (req, res) => {
    const filter = req.query.productId ? { productId: req.query.productId } : {}
    const rows = await StockMovement.find(filter).sort({ createdAt: -1 }).lean()
    res.json(rows.map(mapStockMovement))
  }),
)

router.post(
  '/adjustments',
  validate(adjustSchema),
  asyncHandler(async (req, res) => {
    const product = await getProductRow(req.body.productId)
    if (!product) throw notFound('Produit introuvable')

    const nextQty = product.quantity + req.body.quantity
    if (nextQty < 0) throw badRequest('Stock insuffisant', 'INSUFFICIENT_STOCK')

    const updated = await Product.findByIdAndUpdate(product._id, { quantity: nextQty }, { new: true }).lean()
    await StockMovement.create({
      _id: createId('mv'),
      productId: product._id,
      type: req.body.type,
      quantity: req.body.quantity,
      reason: req.body.reason || null,
    })

    res.json(mapProduct(updated))
  }),
)

export default router
