import { Product, Setting } from '../db/models.js'
import { currentStoreId, tenantFilter } from '../tenant.js'
import { badRequest } from './http.js'

export const DEFAULT_CATEGORIES = ['smartphone', 'accessory']

function normalizeCategory(name) {
  return String(name || '').trim()
}

export async function listStoreCategories() {
  const storeId = currentStoreId()
  const setting = await Setting.findOne(tenantFilter({ _id: storeId })).lean()
  const fromProducts = await Product.distinct('category', tenantFilter())
  const names = []
  const seen = new Set()
  for (const name of [...DEFAULT_CATEGORIES, ...(setting?.categories || []), ...fromProducts]) {
    const value = normalizeCategory(name)
    const key = value.toLowerCase()
    if (!value || seen.has(key)) continue
    seen.add(key)
    names.push(value)
  }
  return names
}

export async function ensureStoreCategory(name) {
  const value = normalizeCategory(name)
  if (!value) throw badRequest('La catégorie est obligatoire.', 'CATEGORY_REQUIRED')
  const existing = await listStoreCategories()
  const found = existing.find((item) => item.toLowerCase() === value.toLowerCase())
  if (found) return found

  const storeId = currentStoreId()
  await Setting.findOneAndUpdate(
    tenantFilter({ _id: storeId }),
    { $addToSet: { categories: value }, $setOnInsert: { storeId, shopName: '' } },
    { upsert: true },
  )
  return value
}
