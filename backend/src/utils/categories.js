import { Product, Setting } from '../db/models.js'
import { currentStoreId, tenantFilter } from '../tenant.js'
import { badRequest } from './http.js'

export const DEFAULT_CATEGORIES = ['smartphone', 'accessory']

const ALIASES = {
  smartphone: ['smartphones', 'téléphone', 'téléphones', 'telephone', 'telephones', 'هاتف', 'هواتف', 'تليفون', 'تليفونات'],
  accessory: ['accessories', 'accessoire', 'accessoires', 'إكسسوار', 'إكسسوارات', 'اكسسوار', 'اكسسوارات', 'ملحق', 'ملحقات'],
}

export function normalizeCategory(name) {
  const value = String(name || '').trim().replace(/\s+/g, ' ')
  const key = value.toLowerCase()
  // « Téléphone » écrit à la main reste la même catégorie que l'ancienne
  return Object.keys(ALIASES).find((id) => ALIASES[id].includes(key)) || value
}

export function categoryKey(name) {
  return normalizeCategory(name).toLowerCase()
}

export async function listStoreCategories() {
  const storeId = currentStoreId()
  const setting = await Setting.findOne(tenantFilter({ _id: storeId })).lean()
  const fromProducts = await Product.distinct('category', tenantFilter())
  const names = []
  const seen = new Set()
  for (const name of [...(setting?.categories || []), ...fromProducts, ...DEFAULT_CATEGORIES]) {
    const value = normalizeCategory(name)
    const key = categoryKey(value)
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
  const found = existing.find((item) => categoryKey(item) === categoryKey(value))
  if (found) return found

  const storeId = currentStoreId()
  await Setting.findOneAndUpdate(
    tenantFilter({ _id: storeId }),
    { $addToSet: { categories: value }, $setOnInsert: { storeId, shopName: '' } },
    { upsert: true },
  )
  return value
}
