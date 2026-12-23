import mongoose from 'mongoose'

const stringId = { type: String, required: true }

const userSchema = new mongoose.Schema(
  {
    _id: stringId,
    username: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: true },
    name: { type: String, required: true },
    role: { type: String, default: 'admin' },
    email: String,
  },
  { timestamps: true, versionKey: false },
)

const productSchema = new mongoose.Schema(
  {
    _id: stringId,
    sku: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    category: { type: String, required: true },
    brand: String,
    purchasePrice: { type: Number, default: 0 },
    salePrice: { type: Number, default: 0 },
    quantity: { type: Number, default: 0 },
    minQuantity: { type: Number, default: 0 },
  },
  { timestamps: true, versionKey: false },
)

const stockMovementSchema = new mongoose.Schema(
  {
    _id: stringId,
    productId: { type: String, required: true, index: true },
    type: { type: String, required: true },
    quantity: { type: Number, required: true },
    reason: String,
    reference: String,
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false },
)

const clientSchema = new mongoose.Schema(
  {
    _id: stringId,
    name: { type: String, required: true },
    phone: String,
    city: String,
    email: String,
    notes: String,
  },
  { timestamps: true, versionKey: false },
)

const supplierSchema = new mongoose.Schema(
  {
    _id: stringId,
    name: { type: String, required: true },
    phone: String,
    city: String,
    email: String,
    notes: String,
  },
  { timestamps: true, versionKey: false },
)

const saleItemSchema = new mongoose.Schema(
  {
    productId: String,
    name: String,
    qty: Number,
    price: Number,
    cost: Number,
  },
  { _id: false },
)

const saleSchema = new mongoose.Schema(
  {
    _id: stringId,
    reference: { type: String, required: true, unique: true },
    clientId: String,
    clientName: { type: String, required: true },
    date: { type: String, required: true },
    total: { type: Number, required: true },
    cost: { type: Number, required: true },
    paid: { type: Number, default: 0 },
    status: { type: String, required: true },
    notes: String,
    items: [saleItemSchema],
  },
  { timestamps: true, versionKey: false },
)

const repairSchema = new mongoose.Schema(
  {
    _id: stringId,
    reference: { type: String, required: true, unique: true },
    clientId: String,
    clientName: { type: String, required: true },
    device: { type: String, required: true },
    issue: { type: String, required: true },
    status: { type: String, required: true },
    date: { type: String, required: true },
    estimatedCost: { type: Number, default: 0 },
    finalCost: Number,
    notes: String,
  },
  { timestamps: true, versionKey: false },
)

const purchaseItemSchema = new mongoose.Schema(
  {
    productId: String,
    name: String,
    qty: Number,
    price: Number,
  },
  { _id: false },
)

const purchaseSchema = new mongoose.Schema(
  {
    _id: stringId,
    reference: { type: String, required: true, unique: true },
    supplierId: String,
    supplierName: { type: String, required: true },
    date: { type: String, required: true },
    amount: { type: Number, required: true },
    paid: { type: Number, default: 0 },
    dueDate: String,
    status: { type: String, required: true },
    notes: String,
    items: [purchaseItemSchema],
  },
  { timestamps: true, versionKey: false },
)

const invoiceSchema = new mongoose.Schema(
  {
    _id: stringId,
    reference: { type: String, required: true, unique: true },
    purchaseId: String,
    supplierId: String,
    supplierName: { type: String, required: true },
    amount: { type: Number, required: true },
    paid: { type: Number, default: 0 },
    dueDate: String,
    status: { type: String, required: true },
  },
  { timestamps: true, versionKey: false },
)

const expenseSchema = new mongoose.Schema(
  {
    _id: stringId,
    label: { type: String, required: true },
    category: { type: String, required: true },
    amount: { type: Number, required: true },
    date: { type: String, required: true },
    notes: String,
  },
  { timestamps: true, versionKey: false },
)

const notificationSchema = new mongoose.Schema(
  {
    _id: stringId,
    type: { type: String, required: true },
    read: { type: Boolean, default: false },
    payload: { type: mongoose.Schema.Types.Mixed, default: {} },
    href: String,
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false },
)

const settingSchema = new mongoose.Schema(
  {
    _id: { type: String, default: 'app' },
    shopName: String,
    city: String,
    phone: String,
    currency: String,
    language: String,
  },
  { versionKey: false },
)

export const User = mongoose.model('User', userSchema)
export const Product = mongoose.model('Product', productSchema)
export const StockMovement = mongoose.model('StockMovement', stockMovementSchema)
export const Client = mongoose.model('Client', clientSchema)
export const Supplier = mongoose.model('Supplier', supplierSchema)
export const Sale = mongoose.model('Sale', saleSchema)
export const Repair = mongoose.model('Repair', repairSchema)
export const Purchase = mongoose.model('Purchase', purchaseSchema)
export const Invoice = mongoose.model('Invoice', invoiceSchema)
export const Expense = mongoose.model('Expense', expenseSchema)
export const Notification = mongoose.model('Notification', notificationSchema)
export const Setting = mongoose.model('Setting', settingSchema)
