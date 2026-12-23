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

export async function getUserById(id) {
  return User.findById(id).lean()
}

export async function getUserByUsername(username) {
  return User.findOne({ username }).lean()
}

export async function getProductRow(id) {
  return Product.findById(id).lean()
}

export async function listProducts() {
  const rows = await Product.find().sort({ name: 1 }).lean()
  return rows.map(mapProduct)
}

export async function getClientRow(id) {
  return Client.findById(id).lean()
}

export async function listClients() {
  const rows = await Client.find().sort({ name: 1 }).lean()
  return rows.map(mapClient)
}

export async function getSupplierRow(id) {
  return Supplier.findById(id).lean()
}

export async function listSuppliers() {
  const rows = await Supplier.find().sort({ name: 1 }).lean()
  return rows.map(mapSupplier)
}

export async function listSales() {
  const rows = await Sale.find().sort({ date: -1 }).lean()
  return rows.map(mapSale)
}

export async function getSaleById(id) {
  return mapSale(await Sale.findById(id).lean())
}

export async function listRepairs() {
  const rows = await Repair.find().sort({ date: -1 }).lean()
  return rows.map(mapRepair)
}

export async function getRepairById(id) {
  return mapRepair(await Repair.findById(id).lean())
}

export async function listPurchases() {
  const rows = await Purchase.find().sort({ date: -1 }).lean()
  return rows.map(mapPurchase)
}

export async function getPurchaseById(id) {
  return mapPurchase(await Purchase.findById(id).lean())
}

export async function listInvoices() {
  const rows = await Invoice.find().sort({ dueDate: 1 }).lean()
  return rows.map(mapInvoice)
}

export async function getInvoiceById(id) {
  return mapInvoice(await Invoice.findById(id).lean())
}

export async function listExpenses() {
  const rows = await Expense.find().sort({ date: -1 }).lean()
  return rows.map(mapExpense)
}

export async function getExpenseById(id) {
  return mapExpense(await Expense.findById(id).lean())
}

export async function listNotifications() {
  const rows = await Notification.find().sort({ createdAt: -1 }).lean()
  return rows.map(mapNotification)
}

export async function getSettings() {
  return mapSettings(await Setting.findById('app').lean())
}

export async function countCollection(model) {
  return model.countDocuments()
}

export { mapUser }
