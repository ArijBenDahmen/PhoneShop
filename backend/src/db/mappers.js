import { stockStatus } from '../utils/money.js'

function docId(row) {
  return row._id || row.id
}

export function mapUser(row) {
  if (!row) return null
  return {
    id: docId(row),
    username: row.username,
    name: row.name,
    role: row.role,
    email: row.email,
  }
}

export function mapProduct(row) {
  if (!row) return null
  const product = {
    id: docId(row),
    sku: row.sku,
    name: row.name,
    category: row.category,
    brand: row.brand,
    purchasePrice: row.purchasePrice,
    salePrice: row.salePrice,
    quantity: row.quantity,
    minQuantity: row.minQuantity,
  }
  return { ...product, stockStatus: stockStatus(product) }
}

export function mapClient(row) {
  if (!row) return null
  return {
    id: docId(row),
    name: row.name,
    phone: row.phone,
    city: row.city,
    email: row.email,
    notes: row.notes,
  }
}

export function mapSupplier(row) {
  if (!row) return null
  return {
    id: docId(row),
    name: row.name,
    phone: row.phone,
    city: row.city,
    email: row.email,
    notes: row.notes,
  }
}

export function mapSale(row) {
  if (!row) return null
  return {
    id: docId(row),
    reference: row.reference,
    clientId: row.clientId,
    clientName: row.clientName,
    date: row.date,
    total: row.total,
    cost: row.cost,
    paid: row.paid,
    status: row.status,
    notes: row.notes,
    items: (row.items || []).map((item) => ({
      productId: item.productId,
      name: item.name,
      qty: item.qty,
      price: item.price,
    })),
  }
}

export function mapRepair(row) {
  if (!row) return null
  return {
    id: docId(row),
    reference: row.reference,
    clientId: row.clientId,
    clientName: row.clientName,
    device: row.device,
    issue: row.issue,
    status: row.status,
    date: row.date,
    estimatedCost: row.estimatedCost,
    finalCost: row.finalCost,
    notes: row.notes,
  }
}

export function mapPurchase(row) {
  if (!row) return null
  return {
    id: docId(row),
    reference: row.reference,
    supplierId: row.supplierId,
    supplierName: row.supplierName,
    date: row.date,
    amount: row.amount,
    paid: row.paid,
    dueDate: row.dueDate,
    status: row.status,
    notes: row.notes,
    items: (row.items || []).map((item) => ({
      productId: item.productId,
      name: item.name,
      qty: item.qty,
      price: item.price,
    })),
  }
}

export function mapInvoice(row) {
  if (!row) return null
  return {
    id: docId(row),
    reference: row.reference,
    purchaseId: row.purchaseId,
    supplierId: row.supplierId,
    supplierName: row.supplierName,
    amount: row.amount,
    paid: row.paid,
    dueDate: row.dueDate,
    status: row.status,
  }
}

export function mapExpense(row) {
  if (!row) return null
  return {
    id: docId(row),
    label: row.label,
    category: row.category,
    amount: row.amount,
    date: row.date,
    notes: row.notes,
  }
}

export function mapNotification(row) {
  if (!row) return null
  return {
    id: docId(row),
    type: row.type,
    read: Boolean(row.read),
    createdAt: row.createdAt,
    payload: row.payload || {},
    href: row.href,
  }
}

export function mapStockMovement(row) {
  return {
    id: docId(row),
    productId: row.productId,
    type: row.type,
    quantity: row.quantity,
    reason: row.reason,
    reference: row.reference,
    createdAt: row.createdAt,
  }
}

export function mapSettings(row) {
  if (!row) return {}
  return {
    shopName: row.shopName,
    city: row.city,
    phone: row.phone,
    currency: row.currency,
    language: row.language,
  }
}
