import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import {
  Client,
  Expense,
  Invoice,
  Notification,
  Product,
  Purchase,
  Repair,
  Sale,
  Setting,
  StockMovement,
  Store,
  Supplier,
  User,
} from '../db/models.js'
import { validate } from '../middleware/validate.js'
import { asyncHandler, badRequest, notFound } from '../utils/http.js'
import { createId } from '../utils/ids.js'
import { addYearsIso, isSubscriptionExpired, todayIsoDate } from '../utils/subscription.js'
import { mapUser } from '../db/mappers.js'

const router = Router()

const STORE_COLLECTIONS = [
  User,
  Product,
  StockMovement,
  Client,
  Supplier,
  Sale,
  Repair,
  Purchase,
  Invoice,
  Expense,
  Notification,
  Setting,
]

function addDaysIso(days, from = new Date()) {
  const next = new Date(from)
  next.setDate(next.getDate() + days)
  return todayIsoDate(next)
}

async function getStoreOrThrow(id) {
  const store = await Store.findById(id).lean()
  if (!store) throw notFound('Boutique introuvable')
  return store
}

async function mapStoreRow(store) {
  const admin = await User.findOne({ storeId: store._id, role: { $in: ['owner', 'admin'] } })
    .sort({ createdAt: 1 })
    .lean()
  return {
    id: store._id,
    name: store.name,
    city: store.city || '',
    phone: store.phone || '',
    adminName: admin?.name || '',
    adminUsername: admin?.username || '',
    status: store.status || 'active',
    subscriptionEndsAt: store.subscriptionEndsAt || '',
    lastLoginAt: store.lastLoginAt || admin?.lastLoginAt || '',
    expired: isSubscriptionExpired(store),
  }
}

router.get(
  '/stats',
  asyncHandler(async (_req, res) => {
    const stores = await Store.find().lean()
    const inThirtyDays = addDaysIso(30)
    const today = todayIsoDate()
    res.json({
      active: stores.filter((store) => (store.status || 'active') === 'active' && !isSubscriptionExpired(store)).length,
      suspended: stores.filter((store) => store.status === 'suspended').length,
      expiringSoon: stores.filter((store) => {
        if (!store.subscriptionEndsAt || store.status === 'suspended') return false
        return store.subscriptionEndsAt >= today && store.subscriptionEndsAt <= inThirtyDays
      }).length,
    })
  }),
)

router.get(
  '/stores',
  asyncHandler(async (req, res) => {
    const query = String(req.query.q || '')
      .trim()
      .toLowerCase()
    const stores = await Store.find().sort({ name: 1 }).lean()
    const rows = await Promise.all(stores.map(mapStoreRow))
    const filtered = query
      ? rows.filter((row) =>
          [row.name, row.city, row.phone, row.adminName, row.adminUsername, row.status]
            .join(' ')
            .toLowerCase()
            .includes(query),
        )
      : rows
    res.json(filtered)
  }),
)

router.post(
  '/stores',
  validate(
    z.object({
      name: z.string().min(2),
      city: z.string().optional().nullable(),
      phone: z.string().optional().nullable(),
      adminName: z.string().min(2),
      temporaryPassword: z.string().min(8),
      subscriptionEndsAt: z.string().optional().nullable(),
    }),
  ),
  asyncHandler(async (req, res) => {
    const adminName = req.body.adminName.trim()
    const existing = await User.findOne({ $or: [{ name: adminName }, { username: adminName }] }).lean()
    if (existing) throw badRequest('Ce nom d’utilisateur est déjà utilisé.', 'NAME_TAKEN')

    const storeId = createId('st')
    const store = await Store.create({
      _id: storeId,
      name: req.body.name.trim(),
      city: req.body.city || '',
      phone: req.body.phone || '',
      status: 'active',
      subscriptionEndsAt: req.body.subscriptionEndsAt || addYearsIso(1),
    })
    await Setting.create({
      _id: storeId,
      storeId,
      shopName: store.name,
      city: store.city,
      phone: store.phone,
      currency: 'TND',
      language: 'fr',
    })
    await User.create({
      _id: createId('u'),
      storeId,
      username: adminName,
      name: adminName,
      passwordHash: await bcrypt.hash(req.body.temporaryPassword, 10),
      role: 'owner',
      mustChangePassword: true,
    })
    res.status(201).json(await mapStoreRow(store.toObject()))
  }),
)

router.put(
  '/stores/:id',
  validate(
    z.object({
      name: z.string().min(2).optional(),
      city: z.string().optional().nullable(),
      phone: z.string().optional().nullable(),
    }),
  ),
  asyncHandler(async (req, res) => {
    const store = await getStoreOrThrow(req.params.id)
    await Store.findByIdAndUpdate(store._id, {
      name: req.body.name ?? store.name,
      city: req.body.city ?? store.city,
      phone: req.body.phone ?? store.phone,
    })
    if (req.body.name || req.body.city || req.body.phone) {
      await Setting.findByIdAndUpdate(store._id, {
        shopName: req.body.name ?? store.name,
        city: req.body.city ?? store.city,
        phone: req.body.phone ?? store.phone,
      })
    }
    res.json(await mapStoreRow(await Store.findById(store._id).lean()))
  }),
)

router.patch(
  '/stores/:id/suspend',
  asyncHandler(async (req, res) => {
    const store = await getStoreOrThrow(req.params.id)
    await Store.findByIdAndUpdate(store._id, { status: 'suspended' })
    res.json(await mapStoreRow(await Store.findById(store._id).lean()))
  }),
)

router.patch(
  '/stores/:id/reactivate',
  asyncHandler(async (req, res) => {
    const store = await getStoreOrThrow(req.params.id)
    await Store.findByIdAndUpdate(store._id, { status: 'active' })
    res.json(await mapStoreRow(await Store.findById(store._id).lean()))
  }),
)

router.get(
  '/stores/:id/users',
  asyncHandler(async (req, res) => {
    const store = await getStoreOrThrow(req.params.id)
    const rows = await User.find({ storeId: store._id }).sort({ name: 1 }).lean()
    res.json(rows.map((row) => mapUser(row, store)))
  }),
)

router.post(
  '/stores/:id/users',
  validate(
    z.object({
      name: z.string().min(2),
      temporaryPassword: z.string().min(8),
    }),
  ),
  asyncHandler(async (req, res) => {
    const store = await getStoreOrThrow(req.params.id)
    const name = req.body.name.trim()
    const existing = await User.findOne({ $or: [{ name }, { username: name }] }).lean()
    if (existing) throw badRequest('Ce nom est déjà utilisé.', 'NAME_TAKEN')

    const user = await User.create({
      _id: createId('u'),
      storeId: store._id,
      username: name,
      name,
      passwordHash: await bcrypt.hash(req.body.temporaryPassword, 10),
      role: 'staff',
      mustChangePassword: true,
    })
    res.status(201).json(mapUser(user.toObject(), store))
  }),
)

router.post(
  '/stores/:id/reset-password',
  validate(z.object({ temporaryPassword: z.string().min(8) })),
  asyncHandler(async (req, res) => {
    const store = await getStoreOrThrow(req.params.id)
    const admin = await User.findOne({ storeId: store._id, role: { $in: ['owner', 'admin'] } }).sort({ createdAt: 1 })
    if (!admin) throw notFound('Administrateur introuvable')
    admin.passwordHash = await bcrypt.hash(req.body.temporaryPassword, 10)
    admin.mustChangePassword = true
    await admin.save()
    res.json({ ok: true })
  }),
)

router.patch(
  '/stores/:id/subscription',
  validate(z.object({ subscriptionEndsAt: z.string().min(8) })),
  asyncHandler(async (req, res) => {
    const store = await getStoreOrThrow(req.params.id)
    await Store.findByIdAndUpdate(store._id, { subscriptionEndsAt: req.body.subscriptionEndsAt })
    res.json(await mapStoreRow(await Store.findById(store._id).lean()))
  }),
)

router.get(
  '/stores/:id/export',
  asyncHandler(async (req, res) => {
    const store = await getStoreOrThrow(req.params.id)
    const payload = { store, exportedAt: new Date().toISOString(), collections: {} }
    for (const model of STORE_COLLECTIONS) {
      const key = model.modelName.toLowerCase()
      const rows = await model.find({ $or: [{ storeId: store._id }, { _id: store._id }] }).lean()
      payload.collections[key] = rows.map((row) => {
        const { passwordHash, ...safe } = row
        return safe
      })
    }
    res.setHeader('Content-Disposition', `attachment; filename="${store._id}-export.json"`)
    res.json(payload)
  }),
)

router.delete(
  '/stores/:id',
  validate(z.object({ confirmName: z.string().min(1) })),
  asyncHandler(async (req, res) => {
    const store = await getStoreOrThrow(req.params.id)
    if (store.status !== 'suspended') {
      throw badRequest('Suspendez d’abord la boutique avant de la supprimer.', 'STORE_NOT_SUSPENDED')
    }
    if (req.body.confirmName.trim() !== store.name) {
      throw badRequest('Le nom saisi ne correspond pas à la boutique.', 'NAME_MISMATCH')
    }
    for (const model of STORE_COLLECTIONS) {
      await model.deleteMany({ $or: [{ storeId: store._id }, { _id: store._id }] })
    }
    await Store.findByIdAndDelete(store._id)
    res.json({ ok: true })
  }),
)

export default router
