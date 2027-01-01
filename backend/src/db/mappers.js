import { stockStatus, stockThreshold } from '../utils/money.js'

function docId(row) {
  return row._id || row.id
}

export function mapUser(row, store) {
  if (!row) return null
  return {
    id: docId(row),
    username: row.username,
    name: row.name,
    role: row.role,
    email: row.email,
    storeId: row.storeId || '',
    storeName: store?.name || row.storeName || '',
    active: row.active !== false,
    mustChangePassword: Boolean(row.mustChangePassword),
  }
}

export function mapProduct(row) {
  if (!row) return null
  const product = {
    id: docId(row),
    sku: row.sku,
    reference: row.reference || '',
    barcode: row.barcode || '',
    imei: row.imei || '',
    imeis: Array.isArray(row.imeis) && row.imeis.length ? row.imeis : (row.imei ? [row.imei] : []),
    imeiTracked: Boolean(row.imeiTracked || row.imei || (row.imeis || []).length),
    name: row.name,
    category: row.category,
    supplierId: row.supplierId || '',
    supplierName: row.supplierName || '',
    brand: row.brand || '',
    model: row.model || '',
    condition: row.condition || 'new',
    color: row.color || '',
    capacity: row.capacity || '',
    warranty: row.warranty || '',
    purchaseDate: row.purchaseDate || '',
    purchasePrice: row.purchasePrice,
    purchasePricePending: Boolean(row.purchasePricePending),
    salePrice: row.salePrice,
    quantity: row.quantity,
    minQuantity: stockThreshold(row.minQuantity),
    photo: row.photo || '',
    active: row.active !== false,
    stockValue: Math.round((Number(row.quantity) || 0) * (Number(row.purchasePrice) || 0) * 1000) / 1000,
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
    subtotal: row.subtotal ?? row.total,
    discount: row.discount || 0,
    total: row.total,
    cost: row.cost,
    paid: row.paid,
    amountReceived: row.amountReceived ?? row.paid,
    changeDue: row.changeDue || 0,
    remainingDue: Math.round(((Number(row.total) || 0) - (Number(row.paid) || 0)) * 1000) / 1000,
    paymentMethod: row.paymentMethod || 'cash',
    status: row.cancelled ? 'cancelled' : row.status,
    notes: row.notes,
    cancelled: Boolean(row.cancelled),
    cancelReason: row.cancelReason || '',
    cancelledAt: row.cancelledAt || '',
    profit: Math.round(((Number(row.total) || 0) - (Number(row.cost) || 0)) * 1000) / 1000,
    items: (row.items || []).map((item) => ({
      productId: item.productId,
      name: item.name,
      qty: item.qty,
      price: item.price,
      discount: item.discount || 0,
      cost: item.cost || 0,
      lineTotal: Math.round(((Number(item.qty) || 0) * (Number(item.price) || 0) - (Number(item.discount) || 0)) * 1000) / 1000,
    })),
    payments:
      row.payments?.length
        ? row.payments.map((payment) => ({
            amount: payment.amount,
            method: payment.method || row.paymentMethod || 'cash',
            date: payment.date || row.date,
            note: payment.note || '',
          }))
        : row.paid
          ? [{ amount: row.paid, method: row.paymentMethod || 'cash', date: row.date, note: '' }]
          : [],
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
    deliveredAt: row.deliveredAt || null,
    estimatedCost: row.estimatedCost,
    finalCost: row.finalCost,
    partsCost: row.partsCost ?? 0,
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
    productName: row.productName || '',
    type: row.type,
    quantity: row.quantity,
    quantityAfter: row.quantityAfter,
    date: row.date || row.createdAt,
    reason: row.reason || '',
    documentRef: row.documentRef || row.reference || '',
    note: row.note || '',
    source: row.source || 'manual',
    userId: row.userId || '',
    userName: row.userName || '',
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
