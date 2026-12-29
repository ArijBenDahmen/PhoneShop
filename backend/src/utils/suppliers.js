import { Supplier } from '../db/models.js'
import { tenantFilter, withStore } from '../tenant.js'
import { badRequest, notFound } from './http.js'
import { createId } from './ids.js'

export function normalizeSupplierName(name) {
  return String(name || '').trim().replace(/\s+/g, ' ')
}

export function supplierKey(name) {
  return normalizeSupplierName(name).toLowerCase()
}

export async function listStoreSuppliers() {
  const rows = await Supplier.find(tenantFilter()).sort({ name: 1 }).lean()
  return rows.map((row) => ({ id: row._id, name: row.name }))
}

export async function findSupplierByName(name) {
  const key = supplierKey(name)
  if (!key) return null
  const rows = await Supplier.find(tenantFilter()).lean()
  return rows.find((row) => supplierKey(row.name) === key) || null
}

export async function findOrCreateSupplier({ name, phone, city, notes }) {
  const value = normalizeSupplierName(name)
  if (!value) throw badRequest('Le nom du fournisseur est obligatoire.', 'SUPPLIER_NAME_REQUIRED')
  const existing = await findSupplierByName(value)
  if (existing) return { supplier: existing, created: false }

  const created = await Supplier.create(withStore({
    _id: createId('s'),
    name: value,
    phone: phone || null,
    city: city || null,
    notes: notes || null,
  }))
  return { supplier: created.toObject(), created: true }
}

export async function resolveProductSupplier(body = {}) {
  if (body.supplierId) {
    const supplier = await Supplier.findOne(tenantFilter({ _id: body.supplierId })).lean()
    if (!supplier) throw notFound('Fournisseur introuvable')
    return supplier
  }
  if (body.newSupplierName) {
    const { supplier } = await findOrCreateSupplier({
      name: body.newSupplierName,
      phone: body.newSupplierPhone,
      city: body.newSupplierAddress,
      notes: body.newSupplierNotes,
    })
    return supplier
  }
  return null
}
