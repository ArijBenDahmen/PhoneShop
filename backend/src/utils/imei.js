import { Product } from '../db/models.js'
import { tenantFilter } from '../tenant.js'
import { badRequest } from './http.js'

export function normalizeImei(value) {
  return String(value || '').trim()
}

export function productImeis(product) {
  const list = Array.isArray(product?.imeis) ? product.imeis.map(normalizeImei).filter(Boolean) : []
  const single = normalizeImei(product?.imei)
  if (single && !list.includes(single) && (product?.quantity || 0) > 0) list.unshift(single)
  return [...new Set(list)]
}

export function isImeiTracked(product) {
  return Boolean(product?.imeiTracked || normalizeImei(product?.imei) || (product?.imeis || []).length)
}

export async function assertUniqueImeis(imeis, excludeId) {
  for (const imei of imeis) {
    const found = await Product.findOne(tenantFilter({
      _id: { $ne: excludeId || null },
      $or: [{ imei }, { imeis: imei }],
    })).lean()
    if (found) throw badRequest('IMEI déjà utilisé.', 'DUPLICATE_IMEI')
  }
}

export function requireImeiList(imeis, quantity) {
  const list = (imeis || []).map(normalizeImei).filter(Boolean)
  if (list.length !== quantity) {
    throw badRequest('Indiquez l’IMEI de chaque unité.', 'IMEI_REQUIRED')
  }
  if (new Set(list).size !== list.length) {
    throw badRequest('Chaque IMEI doit être unique.', 'DUPLICATE_IMEI')
  }
  return list
}
