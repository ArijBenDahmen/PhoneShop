import { Router } from 'express'
import { z } from 'zod'
import { Product, Purchase, Sale, StockMovement } from '../db/models.js'
import { mapProduct, mapPurchase, mapSale, mapStockMovement } from '../db/mappers.js'
import { getProductRow, listProducts } from '../db/queries.js'
import { validate } from '../middleware/validate.js'
import { asyncHandler, notFound } from '../utils/http.js'
import { createId } from '../utils/ids.js'
import { inTransaction } from '../db/transaction.js'
import { tenantFilter, withStore } from '../tenant.js'
import { stockStatus } from '../utils/money.js'
import {
  applyStockChange,
  assertImeiQuantity,
  assertUniqueProductField,
  blankToUndefined,
} from '../utils/stock.js'

const router = Router()

const productSchema = z.object({
  sku: z.string().optional().nullable(),
  reference: z.string().optional().nullable(),
  barcode: z.string().optional().nullable(),
  imei: z.string().optional().nullable(),
  name: z.string().min(1),
  category: z.string().min(1),
  brand: z.string().optional().nullable(),
  model: z.string().optional().nullable(),
  condition: z.enum(['new', 'used']).optional(),
  color: z.string().optional().nullable(),
  capacity: z.string().optional().nullable(),
  warranty: z.string().optional().nullable(),
  purchaseDate: z.string().optional().nullable(),
  purchasePrice: z.number().nonnegative(),
  salePrice: z.number().nonnegative(),
  quantity: z.number().int().nonnegative().optional(),
  minQuantity: z.number().int().nonnegative().optional(),
})

function uniqueFields(body) {
  return {
    sku: blankToUndefined(body.sku),
    reference: blankToUndefined(body.reference),
    barcode: blankToUndefined(body.barcode),
    imei: blankToUndefined(body.imei),
  }
}

async function assertProductUniques(fields, excludeId) {
  await assertUniqueProductField('sku', fields.sku, excludeId)
  await assertUniqueProductField('reference', fields.reference, excludeId)
  await assertUniqueProductField('barcode', fields.barcode, excludeId)
  await assertUniqueProductField('imei', fields.imei, excludeId)
}

function catalogPayload(body, current = {}) {
  const fields = uniqueFields({ ...current, ...body })
  const quantity = body.quantity ?? current.quantity ?? 0
  assertImeiQuantity(fields.imei, quantity)
  return {
    sku: fields.sku || current.sku || `PR-${createId('c').slice(2)}`,
    reference: fields.reference,
    barcode: fields.barcode,
    imei: fields.imei,
    name: body.name ?? current.name,
    category: body.category ?? current.category,
    brand: blankToUndefined(body.brand ?? current.brand),
    model: blankToUndefined(body.model ?? current.model),
    condition: body.condition || current.condition || 'new',
    color: blankToUndefined(body.color ?? current.color),
    capacity: blankToUndefined(body.capacity ?? current.capacity),
    warranty: blankToUndefined(body.warranty ?? current.warranty),
    purchaseDate: blankToUndefined(body.purchaseDate ?? current.purchaseDate),
    purchasePrice: body.purchasePrice ?? current.purchasePrice ?? 0,
    salePrice: body.salePrice ?? current.salePrice ?? 0,
    quantity,
    minQuantity: body.minQuantity ?? current.minQuantity ?? 0,
    active: current.active !== false,
  }
}

async function persistProduct(id, payload, { unsetEmpty = false } = {}) {
  const set = { ...payload }
  const unset = {}
  for (const field of ['reference', 'barcode', 'imei', 'brand', 'model', 'color', 'capacity', 'warranty', 'purchaseDate']) {
    if (!set[field]) {
      delete set[field]
      if (unsetEmpty) unset[field] = 1
    }
  }
  const update = { $set: set }
  if (Object.keys(unset).length) update.$unset = unset
  return Product.findOneAndUpdate(tenantFilter({ _id: id }), update, { new: true, upsert: false }).lean()
}

router.get('/', asyncHandler(async (_req, res) => res.json(await listProducts())))

router.get(
  '/low-stock',
  asyncHandler(async (_req, res) => {
    res.json((await listProducts()).filter((product) => product.active && stockStatus(product) === 'low'))
  }),
)

router.get(
  '/out-of-stock',
  asyncHandler(async (_req, res) => {
    res.json((await listProducts()).filter((product) => product.active && stockStatus(product) === 'out'))
  }),
)

router.get(
  '/:id/sheet',
  asyncHandler(async (req, res) => {
    const row = await getProductRow(req.params.id)
    if (!row) throw notFound('Produit introuvable')
    const product = mapProduct(row)
    const [sales, purchases, movements] = await Promise.all([
      Sale.find(tenantFilter({ 'items.productId': row._id })).sort({ date: -1 }).lean(),
      Purchase.find(tenantFilter({ 'items.productId': row._id })).sort({ date: -1 }).lean(),
      StockMovement.find(tenantFilter({ productId: row._id })).sort({ date: -1, createdAt: -1 }).lean(),
    ])

    res.json({
      product,
      stockValue: product.stockValue,
      sales: sales.map((sale) => {
        const item = (sale.items || []).find((entry) => entry.productId === row._id)
        return {
          ...mapSale(sale),
          qty: item?.qty || 0,
          lineTotal: Math.round(((Number(item?.qty) || 0) * (Number(item?.price) || 0) - (Number(item?.discount) || 0)) * 1000) / 1000,
        }
      }),
      purchases: purchases.map((purchase) => {
        const item = (purchase.items || []).find((entry) => entry.productId === row._id)
        return {
          ...mapPurchase(purchase),
          qty: item?.qty || 0,
          lineTotal: Math.round(((Number(item?.qty) || 0) * (Number(item?.price) || 0) - (Number(item?.discount) || 0)) * 1000) / 1000,
        }
      }),
      movements: movements.map(mapStockMovement),
    })
  }),
)

router.get(
  '/:id/history',
  asyncHandler(async (req, res) => {
    const row = await getProductRow(req.params.id)
    if (!row) throw notFound('Produit introuvable')
    const movements = await StockMovement.find(tenantFilter({ productId: row._id })).sort({ date: -1, createdAt: -1 }).lean()
    res.json(movements.map(mapStockMovement))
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
    const payload = catalogPayload(req.body)
    await assertProductUniques(uniqueFields(payload))
    const productId = await inTransaction(async () => {
      const id = createId('p')
      const created = await Product.create(withStore({
        _id: id,
        ...Object.fromEntries(Object.entries(payload).filter(([, value]) => value !== undefined)),
        quantity: 0,
      }))
      if (payload.quantity > 0) {
        await applyStockChange({
          product: created.toObject(),
          delta: payload.quantity,
          type: 'in',
          reason: 'product_create',
          source: 'product',
        })
      }
      return id
    })
    res.status(201).json(mapProduct(await getProductRow(productId)))
  }),
)

router.put(
  '/:id',
  validate(productSchema.partial().extend({
    name: z.string().min(1).optional(),
    category: z.string().min(1).optional(),
    purchasePrice: z.number().nonnegative().optional(),
    salePrice: z.number().nonnegative().optional(),
  })),
  asyncHandler(async (req, res) => {
    await inTransaction(async () => {
      const current = await getProductRow(req.params.id)
      if (!current) throw notFound('Produit introuvable')
      const payload = catalogPayload(req.body, current)
      await assertProductUniques(uniqueFields(payload), current._id)

      const nextQty = payload.quantity
      payload.quantity = current.quantity
      await persistProduct(current._id, payload, { unsetEmpty: true })

      if (nextQty !== current.quantity) {
        const fresh = await getProductRow(current._id)
        await applyStockChange({
          product: fresh,
          delta: nextQty - current.quantity,
          type: nextQty > current.quantity ? 'in' : 'out',
          reason: 'product_update',
          source: 'product',
        })
      }
    })

    res.json(mapProduct(await getProductRow(req.params.id)))
  }),
)

router.patch(
  '/:id/deactivate',
  asyncHandler(async (req, res) => {
    const current = await getProductRow(req.params.id)
    if (!current) throw notFound('Produit introuvable')
    const updated = await Product.findOneAndUpdate(tenantFilter({ _id: current._id }), { active: false }, { new: true }).lean()
    res.json(mapProduct(updated))
  }),
)

router.patch(
  '/:id/activate',
  asyncHandler(async (req, res) => {
    const current = await getProductRow(req.params.id)
    if (!current) throw notFound('Produit introuvable')
    const updated = await Product.findOneAndUpdate(tenantFilter({ _id: current._id }), { active: true }, { new: true }).lean()
    res.json(mapProduct(updated))
  }),
)

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const current = await getProductRow(req.params.id)
    if (!current) throw notFound('Produit introuvable')
    const updated = await Product.findOneAndUpdate(tenantFilter({ _id: current._id }), { active: false }, { new: true }).lean()
    res.json(mapProduct(updated))
  }),
)

export default router
