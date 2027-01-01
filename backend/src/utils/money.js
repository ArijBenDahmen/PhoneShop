export function roundTnd(amount) {
  return Math.round((Number(amount) || 0) * 1000) / 1000
}

export function remainingDebt(invoice) {
  return roundTnd((Number(invoice.amount) || 0) - (Number(invoice.paid) || 0))
}

export function paymentStatus(amount, paid) {
  const total = roundTnd(amount)
  const settled = roundTnd(paid)
  if (settled <= 0) return 'unpaid'
  if (settled + 0.0005 >= total) return 'paid'
  return 'partial'
}

// Les anciennes réparations livrées n'avaient que la date de dépôt.
export function deliveryDate(repair) {
  return repair.status === 'delivered' ? repair.deliveredAt || repair.date : null
}

export function repairAmount(repair) {
  if (repair?.status !== 'delivered') return 0
  return roundTnd(repair.finalCost ?? repair.estimatedCost ?? 0)
}

export function repairProfit(repair) {
  if (repair?.status !== 'delivered') return 0
  return roundTnd(repairAmount(repair) - (repair.partsCost ?? 0))
}

export function estimatedProfit({ salesTotal, costTotal, expensesTotal, repairsProfit = 0 }) {
  return roundTnd(
    (Number(salesTotal) || 0) + (Number(repairsProfit) || 0) - (Number(costTotal) || 0) - (Number(expensesTotal) || 0),
  )
}

export const LOW_STOCK_THRESHOLD = 5

export function stockThreshold(minQuantity) {
  return Math.max(LOW_STOCK_THRESHOLD, Number(minQuantity) || 0)
}

export function stockStatus(product) {
  const quantity = Number(product.quantity) || 0
  if (quantity <= 0) return 'out'
  return quantity <= stockThreshold(product.minQuantity) ? 'low' : 'ok'
}
