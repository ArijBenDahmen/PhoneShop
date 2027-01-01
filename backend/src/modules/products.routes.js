import { Router } from 'express'
import { z } from 'zod'
import { Product, Purchase, Sale, StockMovement } from '../db/models.js'
import { mapProduct, mapPurchase, mapSale, mapStockMovement, mapSupplier } from '../db/mappers.js'
import { getProductRow, listProducts } from '../db/queries.js'
import { validate } from '../middleware/validate.js'
import { asyncHandler, badRequest, notFound } from '../utils/http.js'
import { createId } from '../utils/ids.js'
import { inTransaction } from '../db/transaction.js'
import { tenantFilter, withStore } from '../tenant.js'
import { requireOwner } from '../middleware/auth.js'
import { isOwner, publicProduct, publicSale } from '../utils/permissions.js'
import { stockStatus, stockThreshold } from '../utils/money.js'
import {
  applyStockChange,
  assertImeiQuantity,
  assertUniqueProductField,
  blankToUndefined,
} from '../utils/stock.js'
import { ensureStoreCategory, listStoreCategories } from '../utils/categories.js'
import { assertProductPhoto } from '../utils/photo.js'
import { findOrCreateSupplier, listStoreSuppliers, resolveProductSupplier } from '../utils/suppliers.js'
import { isImeiTracked, productImeis } from '../utils/imei.js'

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
  purchasePrice: z.number().nonnegative().optional().nullable(),
  salePrice: z.number().nonnegative(),
  quantity: z.number().int().nonnegative().optional(),
  minQuantity: z.number().int().nonnegative().optional(),
  photo: z.string().optional().nullable(),
  supplierId: z.string().optional().nullable(),
  newSupplierName: z.string().optional().nullable(),
  newSupplierPhone: z.string().optional().nullable(),
  newSupplierAddress: z.string().optional().nullable(),
  newSupplierNotes: z.string().optional().nullable(),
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

function catalogPayload(body, current = {}, user) {
  const fields = uniqueFields({ ...current, ...body })
  const quantity = body.quantity ?? current.quantity ?? 0
  if (!current.imeiTracked && !(current.imeis || []).length) {
    assertImeiQuantity(fields.imei, quantity)
  }
  const owner = isOwner(user)
  const purchaseMissing = body.purchasePrice == null || body.purchasePrice === ''
  if (owner && !current._id && purchaseMissing) {
    throw badRequest('Le prix d’achat est obligatoire.', 'PURCHASE_PRICE_REQUIRED')
  }
  const purchasePricePending = !owner && !current._id
    ? purchaseMissing
    : body.purchasePrice != null
      ? false
      : Boolean(current.purchasePricePending)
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
    purchasePrice: purchaseMissing ? (current.purchasePrice ?? 0) : body.purchasePrice,
    purchasePricePending,
    salePrice: body.salePrice ?? current.salePrice ?? 0,
    quantity,
    minQuantity: stockThreshold(body.minQuantity ?? current.minQuantity),
    photo: body.photo === undefined ? current.photo || '' : assertProductPhoto(body.photo),
    active: current.active !== false,
    imeiTracked: Boolean(fields.imei || current.imeiTracked || (current.imeis || []).length),
    imeis: fields.imei
      ? (quantity > 0 ? [fields.imei] : productImeis(current).filter((item) => item !== current.imei))
      : productImeis({ ...current, quantity }),
  }
}

async function persistProduct(id, payload, { unsetEmpty = false } = {}) {
  const set = { ...payload }
  const unset = {}
  for (const field of ['reference', 'barcode', 'imei', 'brand', 'model', 'color', 'capacity', 'warranty', 'purchaseDate', 'photo', 'supplierId', 'supplierName']) {
    if (!set[field]) {
      delete set[field]
      if (unsetEmpty) unset[field] = 1
    }
  }
  const update = { $set: set }
  if (Object.keys(unset).length) update.$unset = unset
  return Product.findOneAndUpdate(tenantFilter({ _id: id }), update, { new: true, upsert: false }).lean()
}

router.get('/', asyncHandler(async (req, res) => {
  res.json((await listProducts()).map((product) => publicProduct(product, req.user)))
}))

router.get(
  '/categories',
  asyncHandler(async (_req, res) => {
    res.json(await listStoreCategories())
  }),
)

router.post(
  '/categories',
  validate(z.object({ name: z.string().min(1) })),
  asyncHandler(async (req, res) => {
    const name = await ensureStoreCategory(req.body.name, { standalone: true })
    res.status(201).json({ name, categories: await listStoreCategories() })
  }),
)

router.get(
  '/suppliers',
  asyncHandler(async (_req, res) => {
    res.json(await listStoreSuppliers())
  }),
)

router.post(
  '/suppliers',
  validate(z.object({
    name: z.string().min(1),
    phone: z.string().optional().nullable(),
    city: z.string().optional().nullable(),
    address: z.string().optional().nullable(),
    notes: z.string().optional().nullable(),
  })),
  asyncHandler(async (req, res) => {
    const { supplier, created } = await findOrCreateSupplier({
      name: req.body.name,
      phone: req.body.phone,
      city: req.body.city || req.body.address,
      notes: req.body.notes,
    })
    res.status(created ? 201 : 200).json(mapSupplier(supplier))
  }),
)

router.get(
  '/lookup',
  asyncHandler(async (req, res) => {
    const code = String(req.query.code || '').trim()
    if (!code) throw badRequest('Code manquant.', 'CODE_REQUIRED')
    const row = await Product.findOne(tenantFilter({ $or: [{ barcode: code }, { imei: code }, { imeis: code }] })).lean()
    if (!row) {
      res.json({ found: false, code })
      return
    }
    const matchedImei = [row.imei, ...(row.imeis || [])].includes(code) ? code : ''
    res.json({ found: true, matchedImei, product: publicProduct(mapProduct(row), req.user) })
  }),
)

router.get(
  '/low-stock',
  asyncHandler(async (req, res) => {
    res.json((await listProducts()).filter((product) => product.active && stockStatus(product) === 'low').map((product) => publicProduct(product, req.user)))
  }),
)

router.get(
  '/out-of-stock',
  asyncHandler(async (req, res) => {
    res.json((await listProducts()).filter((product) => product.active && stockStatus(product) === 'out').map((product) => publicProduct(product, req.user)))
  }),
)

router.get(
  '/:id/sheet',
  asyncHandler(async (req, res) => {
    const row = await getProductRow(req.params.id)
    if (!row) throw notFound('Produit introuvable')
    const product = publicProduct(mapProduct(row), req.user)
    const owner = isOwner(req.user)
    const [sales, purchases, movements] = await Promise.all([
      Sale.find(tenantFilter({ 'items.productId': row._id })).sort({ date: -1 }).lean(),
      owner ? Purchase.find(tenantFilter({ 'items.productId': row._id })).sort({ date: -1 }).lean() : Promise.resolve([]),
      StockMovement.find(tenantFilter({ productId: row._id })).sort({ date: -1, createdAt: -1 }).lean(),
    ])

    res.json({
      product,
      stockValue: owner ? mapProduct(row).stockValue : undefined,
      sales: sales.map((sale) => {
        const item = (sale.items || []).find((entry) => entry.productId === row._id)
        return {
          ...publicSale(mapSale(sale), req.user),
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
    res.json(publicProduct(product, req.user))
  }),
)

router.post(
  '/',
  validate(productSchema),
  asyncHandler(async (req, res) => {
    const payload = catalogPayload(req.body, {}, req.user)
    payload.category = await ensureStoreCategory(payload.category)
    const supplier = await resolveProductSupplier(req.body)
    payload.supplierId = supplier?._id || undefined
    payload.supplierName = supplier?.name || undefined
    if (payload.imei) {
      payload.imeiTracked = true
      payload.imeis = payload.quantity > 0 ? [payload.imei] : []
    }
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
    res.status(201).json(publicProduct(mapProduct(await getProductRow(productId)), req.user))
  }),
)

router.put(
  '/:id',
  requireOwner,
  validate(productSchema.partial().extend({
    name: z.string().min(1).optional(),
    category: z.string().min(1).optional(),
    purchasePrice: z.number().nonnegative().optional(),
    salePrice: z.number().nonnegative().optional(),
    photo: z.string().optional().nullable(),
  })),
  asyncHandler(async (req, res) => {
    await inTransaction(async () => {
      const current = await getProductRow(req.params.id)
      if (!current) throw notFound('Produit introuvable')
      const payload = catalogPayload(req.body, current, req.user)
      payload.category = await ensureStoreCategory(payload.category)
      const supplier = await resolveProductSupplier({
        supplierId: req.body.supplierId === undefined ? current.supplierId : req.body.supplierId,
        newSupplierName: req.body.newSupplierName,
        newSupplierPhone: req.body.newSupplierPhone,
        newSupplierAddress: req.body.newSupplierAddress,
        newSupplierNotes: req.body.newSupplierNotes,
      })
      payload.supplierId = supplier?._id || undefined
      payload.supplierName = supplier?.name || undefined
      await assertProductUniques(uniqueFields(payload), current._id)

      const nextQty = payload.quantity
      if (isImeiTracked(current) && nextQty !== current.quantity) {
        throw badRequest('Utilisez + Stock pour un téléphone suivi par IMEI.', 'IMEI_STOCK')
      }
      payload.quantity = current.quantity
      payload.imeis = productImeis(current)
      payload.imeiTracked = isImeiTracked(current) || Boolean(payload.imei)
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
  requireOwner,
  asyncHandler(async (req, res) => {
    const current = await getProductRow(req.params.id)
    if (!current) throw notFound('Produit introuvable')
    const updated = await Product.findOneAndUpdate(tenantFilter({ _id: current._id }), { active: false }, { new: true }).lean()
    res.json(mapProduct(updated))
  }),
)

router.patch(
  '/:id/activate',
  requireOwner,
  asyncHandler(async (req, res) => {
    const current = await getProductRow(req.params.id)
    if (!current) throw notFound('Produit introuvable')
    const updated = await Product.findOneAndUpdate(tenantFilter({ _id: current._id }), { active: true }, { new: true }).lean()
    res.json(mapProduct(updated))
  }),
)

router.delete(
  '/:id',
  requireOwner,
  asyncHandler(async (req, res) => {
    const current = await getProductRow(req.params.id)
    if (!current) throw notFound('Produit introuvable')
    const updated = await Product.findOneAndUpdate(tenantFilter({ _id: current._id }), { active: false }, { new: true }).lean()
    res.json(mapProduct(updated))
  }),
)

export default router
