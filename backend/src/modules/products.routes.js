import { Router } from 'express'
import { z } from 'zod'
import { Product } from '../db/models.js'
import { mapProduct } from '../db/mappers.js'
import { getProductRow, listProducts } from '../db/queries.js'
import { validate } from '../middleware/validate.js'
import { asyncHandler, badRequest, notFound } from '../utils/http.js'
import { createId } from '../utils/ids.js'
import { stockStatus } from '../utils/money.js'

const router = Router()

const productSchema = z.object({
  sku: z.string().min(1),
  name: z.string().min(1),
  category: z.string().min(1),
  brand: z.string().optional().nullable(),
  purchasePrice: z.number().nonnegative(),
  salePrice: z.number().nonnegative(),
  quantity: z.number().int().nonnegative().optional(),
  minQuantity: z.number().int().nonnegative().optional(),
})

router.get('/', asyncHandler(async (_req, res) => res.json(await listProducts())))

router.get(
  '/low-stock',
  asyncHandler(async (_req, res) => {
    res.json((await listProducts()).filter((product) => stockStatus(product) === 'low'))
  }),
)

router.get(
  '/out-of-stock',
  asyncHandler(async (_req, res) => {
    res.json((await listProducts()).filter((product) => stockStatus(product) === 'out'))
  }),
)

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const product = mapProduct(await getProductRow(req.params.id))
    if (!product) throw notFound('Produit introuvable')
    res.json(product)
  }),
)

router.post(
  '/',
  validate(productSchema),
  asyncHandler(async (req, res) => {
    const existing = await Product.findOne({ sku: req.body.sku }).lean()
    if (existing) throw badRequest('Ce SKU existe déjà', 'SKU_EXISTS')

    const product = await Product.create({
      _id: createId('p'),
      sku: req.body.sku,
      name: req.body.name,
      category: req.body.category,
      brand: req.body.brand || null,
      purchasePrice: req.body.purchasePrice,
      salePrice: req.body.salePrice,
      quantity: req.body.quantity ?? 0,
      minQuantity: req.body.minQuantity ?? 0,
    })
    res.status(201).json(mapProduct(product.toObject()))
  }),
)

router.put(
  '/:id',
  validate(productSchema.partial()),
  asyncHandler(async (req, res) => {
    const current = await getProductRow(req.params.id)
    if (!current) throw notFound('Produit introuvable')

    const updated = await Product.findByIdAndUpdate(
      current._id,
      {
        sku: req.body.sku ?? current.sku,
        name: req.body.name ?? current.name,
        category: req.body.category ?? current.category,
        brand: req.body.brand ?? current.brand,
        purchasePrice: req.body.purchasePrice ?? current.purchasePrice,
        salePrice: req.body.salePrice ?? current.salePrice,
        quantity: req.body.quantity ?? current.quantity,
        minQuantity: req.body.minQuantity ?? current.minQuantity,
      },
      { new: true },
    ).lean()
    res.json(mapProduct(updated))
  }),
)

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const current = await getProductRow(req.params.id)
    if (!current) throw notFound('Produit introuvable')
    await Product.findByIdAndDelete(current._id)
    res.json({ ok: true })
  }),
)

export default router
