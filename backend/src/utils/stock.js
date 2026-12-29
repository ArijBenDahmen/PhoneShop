import { Product, StockMovement } from '../db/models.js'
import { badRequest } from './http.js'
import { createId } from './ids.js'
import { toInputDate } from './dates.js'
import { currentUser, tenantFilter, withStore } from '../tenant.js'

export function blankToUndefined(value) {
  const text = String(value ?? '').trim()
  return text || undefined
}

export function assertImeiQuantity(imei, quantity) {
  if (imei && quantity !== 0 && quantity !== 1) {
    throw badRequest('Un produit avec IMEI ne peut avoir qu’une quantité de 0 ou 1.', 'IMEI_QUANTITY')
  }
}

export async function assertUniqueProductField(field, value, excludeId) {
  if (!value) return
  const query = field === 'imei'
    ? { _id: { $ne: excludeId || null }, $or: [{ imei: value }, { imeis: value }] }
    : { [field]: value, _id: { $ne: excludeId || null } }
  const found = await Product.findOne(tenantFilter(query)).lean()
  if (!found) return
  const codes = {
    sku: 'DUPLICATE_CODE',
    reference: 'DUPLICATE_REFERENCE',
    barcode: 'DUPLICATE_BARCODE',
    imei: 'DUPLICATE_IMEI',
  }
  throw badRequest(`${field} déjà utilisé.`, codes[field] || 'DUPLICATE')
}

export async function applyStockChange({
  product,
  delta,
  type,
  reason,
  documentRef,
  note,
  date,
  source,
}) {
  const change = Number(delta) || 0
  if (change === 0) return product
  if (!reason || !String(reason).trim()) {
    throw badRequest('Le motif est obligatoire.', 'REASON_REQUIRED')
  }

  // la base vérifie la quantité et la modifie en une seule opération
  const condition = { _id: product._id }
  if (change < 0) condition.quantity = { $gte: -change }
  else if (product.imei && !product.imeiTracked && !(product.imeis || []).length) {
    condition.quantity = { $lte: 1 - change }
  }

  const updated = await Product.findOneAndUpdate(
    tenantFilter(condition),
    { $inc: { quantity: change } },
    { new: true },
  ).lean()
  if (!updated) {
    if (change < 0) throw badRequest('Le stock ne peut pas devenir négatif.', 'NEGATIVE_STOCK')
    assertImeiQuantity(product.imei, 2)
  }
  const nextQty = updated.quantity
  await StockMovement.create(withStore({
    _id: createId('mv'),
    productId: product._id,
    productName: product.name,
    type,
    quantity: change,
    quantityAfter: nextQty,
    date: date || toInputDate(new Date()),
    reason: String(reason).trim(),
    documentRef: blankToUndefined(documentRef) || undefined,
    note: blankToUndefined(note) || undefined,
    source: source || 'manual',
    reference: blankToUndefined(documentRef) || undefined,
    userId: currentUser()?.id || undefined,
    userName: currentUser()?.name || undefined,
  }))
  return updated
}

export function movementDate(value) {
  if (!value) return toInputDate(new Date())
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) {
    throw badRequest('Date de mouvement invalide.', 'INVALID_DATE')
  }
  return toInputDate(parsed)
}
