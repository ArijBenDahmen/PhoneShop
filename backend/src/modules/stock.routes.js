import { Router } from 'express'
import { z } from 'zod'
import { Product, StockMovement } from '../db/models.js'
import { mapProduct, mapStockMovement } from '../db/mappers.js'
import { getProductRow, listProducts } from '../db/queries.js'
import { validate } from '../middleware/validate.js'
import { asyncHandler, badRequest, notFound } from '../utils/http.js'
import { stockStatus } from '../utils/money.js'
import { inTransaction } from '../db/transaction.js'
import { applyStockChange, movementDate } from '../utils/stock.js'
import { tenantFilter } from '../tenant.js'
import { requireOwner } from '../middleware/auth.js'
import { publicProduct } from '../utils/permissions.js'
import { assertUniqueImeis, isImeiTracked, productImeis, requireImeiList } from '../utils/imei.js'

const router = Router()

const movementSchema = z.object({
  productId: z.string().min(1),
  type: z.enum(['in', 'out', 'adjust']),
  quantity: z.number().int(),
  date: z.string().optional().nullable(),
  reason: z.string().min(1),
  documentRef: z.string().optional().nullable(),
  note: z.string().optional().nullable(),
})

function signedDelta(type, quantity) {
  if (type === 'in') {
    if (quantity <= 0) throw badRequest('La quantité d’entrée doit être positive.', 'INVALID_QUANTITY')
    return quantity
  }
  if (type === 'out') {
    if (quantity <= 0) throw badRequest('La quantité de sortie doit être positive.', 'INVALID_QUANTITY')
    return -quantity
  }
  if (quantity === 0) throw badRequest('L’ajustement ne peut pas être nul.', 'INVALID_QUANTITY')
  return quantity
}

async function createMovement(body, source = 'manual') {
  const product = await getProductRow(body.productId)
  if (!product) throw notFound('Produit introuvable')
  if (product.active === false) throw badRequest('Produit désactivé.', 'PRODUCT_INACTIVE')

  const updated = await applyStockChange({
    product,
    delta: signedDelta(body.type, body.quantity),
    type: body.type,
    reason: body.reason,
    documentRef: body.documentRef,
    note: body.note,
    date: movementDate(body.date),
    source,
  })
  return mapProduct(updated)
}

router.get('/', asyncHandler(async (req, res) => {
  res.json((await listProducts()).map((product) => publicProduct(product, req.user)))
}))

router.get(
  '/alerts',
  asyncHandler(async (req, res) => {
    res.json((await listProducts()).filter((product) => product.active && stockStatus(product) !== 'ok').map((product) => publicProduct(product, req.user)))
  }),
)

router.get(
  '/movements',
  asyncHandler(async (req, res) => {
    const filter = {}
    if (req.query.productId) filter.productId = req.query.productId
    if (req.query.type) filter.type = req.query.type
    if (req.query.source) filter.source = req.query.source
    if (req.query.from || req.query.to) {
      filter.date = {}
      if (req.query.from) filter.date.$gte = req.query.from
      if (req.query.to) filter.date.$lte = req.query.to
    }
    const rows = await StockMovement.find(tenantFilter(filter)).sort({ date: -1, createdAt: -1 }).lean()
    res.json(rows.map(mapStockMovement))
  }),
)

router.post(
  '/add',
  requireOwner,
  validate(z.object({
    productId: z.string().min(1),
    quantity: z.number().int().positive().default(1),
    imeis: z.array(z.string()).optional(),
  })),
  asyncHandler(async (req, res) => {
    const product = await getProductRow(req.body.productId)
    if (!product) throw notFound('Produit introuvable')
    if (product.active === false) throw badRequest('Produit désactivé.', 'PRODUCT_INACTIVE')
    const quantity = req.body.quantity || 1

    const updated = await inTransaction(async () => {
      let nextImeis = productImeis(product)
      if (isImeiTracked(product)) {
        const added = requireImeiList(req.body.imeis, quantity)
        await assertUniqueImeis(added, product._id)
        nextImeis = [...nextImeis, ...added]
        await Product.findOneAndUpdate(tenantFilter({ _id: product._id }), {
          imeiTracked: true,
          imeis: nextImeis,
          imei: nextImeis[0],
        })
      }
      const fresh = await getProductRow(product._id)
      return applyStockChange({
        product: fresh,
        delta: quantity,
        type: 'in',
        reason: 'stock_add',
        source: 'manual',
      })
    })
    res.status(201).json(publicProduct(mapProduct(updated), req.user))
  }),
)

router.post(
  '/movements',
  requireOwner,
  validate(movementSchema),
  asyncHandler(async (req, res) => {
    res.status(201).json(await inTransaction(() => createMovement(req.body, 'manual')))
  }),
)

router.post(
  '/adjustments',
  requireOwner,
  validate(
    z.object({
      productId: z.string().min(1),
      quantity: z.number().int(),
      type: z.enum(['in', 'out', 'adjust']).default('adjust'),
      reason: z.string().min(1),
      date: z.string().optional().nullable(),
      documentRef: z.string().optional().nullable(),
      note: z.string().optional().nullable(),
    }),
  ),
  asyncHandler(async (req, res) => {
    const type = req.body.type || 'adjust'
    const quantity = type === 'adjust' ? req.body.quantity : Math.abs(req.body.quantity)
    res.json(await inTransaction(() => createMovement({ ...req.body, type, quantity }, 'manual')))
  }),
)

export default router
