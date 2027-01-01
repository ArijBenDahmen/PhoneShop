import mongoose from 'mongoose'
import { LOW_STOCK_THRESHOLD } from '../utils/money.js'

const stringId = { type: String, required: true }

const storeSchema = new mongoose.Schema(
  {
    _id: stringId,
    name: { type: String, required: true },
    city: String,
    phone: String,
    status: { type: String, enum: ['active', 'suspended'], default: 'active' },
    subscriptionEndsAt: String,
    lastLoginAt: String,
  },
  { timestamps: true, versionKey: false },
)

const userSchema = new mongoose.Schema(
  {
    _id: stringId,
    storeId: { type: String, index: true },
    username: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: true },
    name: { type: String, required: true, unique: true },
    role: { type: String, default: 'owner' },
    email: String,
    active: { type: Boolean, default: true },
    mustChangePassword: { type: Boolean, default: false },
    lastLoginAt: String,
  },
  { timestamps: true, versionKey: false },
)

const productSchema = new mongoose.Schema(
  {
    _id: stringId,
    storeId: { type: String, required: true, index: true },
    sku: { type: String, required: true },
    reference: { type: String },
    barcode: { type: String },
    imei: { type: String },
    imeis: { type: [String], default: [] },
    imeiTracked: { type: Boolean, default: false },
    name: { type: String, required: true },
    category: { type: String, required: true },
    supplierId: String,
    supplierName: String,
    brand: String,
    model: String,
    condition: { type: String, enum: ['new', 'used'], default: 'new' },
    color: String,
    capacity: String,
    warranty: String,
    purchaseDate: String,
    purchasePrice: { type: Number, default: 0 },
    purchasePricePending: { type: Boolean, default: false },
    salePrice: { type: Number, default: 0 },
    quantity: { type: Number, default: 0 },
    minQuantity: { type: Number, default: LOW_STOCK_THRESHOLD },
    photo: String,
    active: { type: Boolean, default: true },
  },
  { timestamps: true, versionKey: false },
)

const stockMovementSchema = new mongoose.Schema(
  {
    _id: stringId,
    storeId: { type: String, required: true, index: true },
    productId: { type: String, required: true, index: true },
    productName: String,
    type: { type: String, required: true },
    quantity: { type: Number, required: true },
    quantityAfter: Number,
    date: { type: String, required: true },
    reason: { type: String, required: true },
    documentRef: String,
    note: String,
    source: { type: String, default: 'manual' },
    reference: String,
    userId: String,
    userName: String,
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false },
)

const clientSchema = new mongoose.Schema(
  {
    _id: stringId,
    storeId: { type: String, required: true, index: true },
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
    storeId: { type: String, required: true, index: true },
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
    discount: { type: Number, default: 0 },
    cost: Number,
    imeis: { type: [String], default: [] },
  },
  { _id: false },
)

const salePaymentSchema = new mongoose.Schema(
  {
    amount: Number,
    method: String,
    date: String,
    note: String,
  },
  { _id: false },
)

const saleSchema = new mongoose.Schema(
  {
    _id: stringId,
    storeId: { type: String, required: true, index: true },
    reference: { type: String, required: true },
    clientId: String,
    clientName: { type: String, default: '' },
    date: { type: String, required: true },
    subtotal: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    total: { type: Number, required: true },
    cost: { type: Number, required: true },
    paid: { type: Number, default: 0 },
    amountReceived: { type: Number, default: 0 },
    changeDue: { type: Number, default: 0 },
    paymentMethod: { type: String, default: 'cash' },
    status: { type: String, required: true },
    notes: String,
    cancelled: { type: Boolean, default: false },
    cancelReason: String,
    cancelledAt: String,
    items: [saleItemSchema],
    payments: [salePaymentSchema],
  },
  { timestamps: true, versionKey: false },
)

const repairSchema = new mongoose.Schema(
  {
    _id: stringId,
    storeId: { type: String, required: true, index: true },
    reference: { type: String, required: true },
    clientId: String,
    clientName: { type: String, required: true },
    device: { type: String, required: true },
    issue: { type: String, required: true },
    status: { type: String, required: true },
    date: { type: String, required: true },
    deliveredAt: String,
    estimatedCost: { type: Number, default: 0 },
    finalCost: Number,
    partsCost: { type: Number, default: 0, min: 0 },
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
    storeId: { type: String, required: true, index: true },
    reference: { type: String, required: true },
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
    storeId: { type: String, required: true, index: true },
    reference: { type: String, required: true },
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
    storeId: { type: String, required: true, index: true },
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
    storeId: { type: String, required: true, index: true },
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
    storeId: { type: String, required: true, index: true },
    shopName: String,
    city: String,
    phone: String,
    currency: String,
    language: String,
    categories: { type: [String], default: [] },
  },
  { versionKey: false },
)

productSchema.index({ storeId: 1, sku: 1 }, { unique: true })
productSchema.index(
  { storeId: 1, reference: 1 },
  { unique: true, partialFilterExpression: { reference: { $type: 'string', $gt: '' } } },
)
productSchema.index(
  { storeId: 1, barcode: 1 },
  { unique: true, partialFilterExpression: { barcode: { $type: 'string', $gt: '' } } },
)
productSchema.index(
  { storeId: 1, imei: 1 },
  { unique: true, partialFilterExpression: { imei: { $type: 'string', $gt: '' } } },
)
productSchema.index({ storeId: 1, imeis: 1 })
saleSchema.index({ storeId: 1, reference: 1 }, { unique: true })
repairSchema.index({ storeId: 1, reference: 1 }, { unique: true })
purchaseSchema.index({ storeId: 1, reference: 1 }, { unique: true })
invoiceSchema.index({ storeId: 1, reference: 1 }, { unique: true })

export const Store = mongoose.model('Store', storeSchema)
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
