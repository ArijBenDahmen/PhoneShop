import { addYearsIso } from '../utils/subscription.js'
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
} from './models.js'

const TENANT_MODELS = [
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
]

const INDEX_MODELS = [Product, Sale, Repair, Purchase, Invoice, Setting, Notification]

async function dropIndexIfExists(model, name) {
  try {
    await model.collection.dropIndex(name)
  } catch (error) {
    if (error.code !== 27 && error.codeName !== 'IndexNotFound') throw error
  }
}

export async function resolveCurrentStoreId() {
  const username = String(process.env.ADMIN_USERNAME || 'admin').trim()
  const named = await User.findOne({ $or: [{ username }, { name: username }] }).lean()
  if (named?.storeId) return named.storeId

  const stores = await Store.find().lean()
  if (stores.length === 1) return stores[0]._id

  const owner = await User.findOne({ role: { $in: ['owner', 'admin'] } })
    .sort({ createdAt: 1 })
    .lean()
  return owner?.storeId || stores[0]?._id || null
}

export async function attachExistingData(storeId) {
  if (!storeId) return { storeId: null, attached: 0 }

  let attached = 0
  for (const model of TENANT_MODELS) {
    const missing = await model.updateMany(
      { $or: [{ storeId: { $exists: false } }, { storeId: null }, { storeId: '' }] },
      { $set: { storeId } },
    )
    attached += missing.modifiedCount || 0
  }

  const currentSettings = await Setting.findById(storeId).lean()
  const legacySettings = await Setting.findById('app').lean()
  if (!currentSettings) {
    const source = legacySettings || {}
    await Setting.create({
      _id: storeId,
      storeId,
      shopName: source.shopName || 'PhoneShop',
      city: source.city || '',
      phone: source.phone || '',
      currency: source.currency || 'TND',
      language: source.language || 'fr',
    })
    attached += 1
  } else if (!currentSettings.storeId) {
    await Setting.updateOne({ _id: storeId }, { $set: { storeId } })
    attached += 1
  }

  if (legacySettings && !legacySettings.storeId) {
    await Setting.updateOne({ _id: 'app' }, { $set: { storeId } })
  }

  const stores = await Store.find().lean()
  for (const store of stores) {
    const patch = {}
    if (!store.status) patch.status = 'active'
    if (!store.subscriptionEndsAt) patch.subscriptionEndsAt = addYearsIso(1)
    if (Object.keys(patch).length) {
      await Store.updateOne({ _id: store._id }, { $set: patch })
      attached += 1
    }
  }

  for (const field of ['reference', 'barcode', 'imei']) {
    await Product.updateMany({ $or: [{ [field]: null }, { [field]: '' }] }, { $unset: { [field]: 1 } })
  }

  const oldIndexes = [
    [Product, ['sku_1', 'reference_1', 'barcode_1', 'imei_1']],
    [Sale, ['reference_1']],
    [Repair, ['reference_1']],
    [Purchase, ['reference_1']],
    [Invoice, ['reference_1']],
  ]
  for (const [model, names] of oldIndexes) {
    for (const name of names) {
      await dropIndexIfExists(model, name)
    }
  }

  for (const model of INDEX_MODELS) {
    await model.syncIndexes()
  }

  return { storeId, attached }
}
