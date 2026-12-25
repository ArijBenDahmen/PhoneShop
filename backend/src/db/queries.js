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
  Store,
  Supplier,
  User,
} from './models.js'
import {
  mapClient,
  mapExpense,
  mapInvoice,
  mapNotification,
  mapProduct,
  mapPurchase,
  mapRepair,
  mapSale,
  mapSettings,
  mapSupplier,
  mapUser,
} from './mappers.js'
import { currentStoreId, tenantFilter } from '../tenant.js'
import { nextReference, referenceNumber } from '../utils/ids.js'

export async function getUserById(id) {
  return User.findById(id).lean()
}

export async function getUserByUsername(username) {
  return User.findOne({ username }).lean()
}

export async function getUserByLogin(login) {
  const value = String(login || '').trim()
  if (!value) return null
  return User.findOne({
    $or: [{ username: value }, { name: value }],
  }).lean()
}

export async function getStoreById(id) {
  return Store.findById(id).lean()
}

export async function getProductRow(id) {
  return Product.findOne(tenantFilter({ _id: id })).lean()
}

export async function listProducts() {
  const rows = await Product.find(tenantFilter()).sort({ name: 1 }).lean()
  return rows.map(mapProduct)
}

export async function getClientRow(id) {
  return Client.findOne(tenantFilter({ _id: id })).lean()
}

export async function listClients() {
  const rows = await Client.find(tenantFilter()).sort({ name: 1 }).lean()
  return rows.map(mapClient)
}

export async function getSupplierRow(id) {
  return Supplier.findOne(tenantFilter({ _id: id })).lean()
}

export async function listSuppliers() {
  const rows = await Supplier.find(tenantFilter()).sort({ name: 1 }).lean()
  return rows.map(mapSupplier)
}

export async function listSales() {
  const rows = await Sale.find(tenantFilter()).sort({ date: -1 }).lean()
  return rows.map(mapSale)
}

export async function getSaleById(id) {
  return mapSale(await Sale.findOne(tenantFilter({ _id: id })).lean())
}

export async function listRepairs() {
  const rows = await Repair.find(tenantFilter()).sort({ date: -1 }).lean()
  return rows.map(mapRepair)
}

export async function getRepairById(id) {
  return mapRepair(await Repair.findOne(tenantFilter({ _id: id })).lean())
}

export async function listPurchases() {
  const rows = await Purchase.find(tenantFilter()).sort({ date: -1 }).lean()
  return rows.map(mapPurchase)
}

export async function getPurchaseById(id) {
  return mapPurchase(await Purchase.findOne(tenantFilter({ _id: id })).lean())
}

export async function listInvoices() {
  const rows = await Invoice.find(tenantFilter()).sort({ dueDate: 1 }).lean()
  return rows.map(mapInvoice)
}

export async function getInvoiceById(id) {
  return mapInvoice(await Invoice.findOne(tenantFilter({ _id: id })).lean())
}

export async function listExpenses() {
  const rows = await Expense.find(tenantFilter()).sort({ date: -1 }).lean()
  return rows.map(mapExpense)
}

export async function getExpenseById(id) {
  return mapExpense(await Expense.findOne(tenantFilter({ _id: id })).lean())
}

export async function listNotifications() {
  const rows = await Notification.find(tenantFilter()).sort({ createdAt: -1 }).lean()
  return rows.map(mapNotification)
}

export async function getSettings() {
  const storeId = currentStoreId()
  return mapSettings(await Setting.findOne(tenantFilter({ _id: storeId })).lean())
}

export async function countCollection(model) {
  return model.countDocuments(tenantFilter())
}

export async function nextStoreReference(model, prefix) {
  const year = new Date().getFullYear()
  const rows = await model.find(tenantFilter()).select('reference').lean()
  const lastNumber = rows.reduce(
    (max, row) => Math.max(max, referenceNumber(row.reference, prefix, year)),
    0,
  )
  return nextReference(prefix, lastNumber)
}

export { mapUser }
