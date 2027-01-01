export function sumBy(items, getter) {
  return items.reduce((total, item) => total + (Number(getter(item)) || 0), 0)
}

export function roundTnd(amount) {
  return Math.round((Number(amount) || 0) * 1000) / 1000
}

export function repairAmount(repair) {
  if (!repair || repair.status === 'cancelled') return 0
  return roundTnd(repair.finalCost ?? repair.estimatedCost ?? 0)
}

export function estimatedProfit({ salesTotal, costTotal, expensesTotal, repairsTotal = 0 }) {
  return roundTnd(
    (Number(salesTotal) || 0) + (Number(repairsTotal) || 0) - (Number(costTotal) || 0) - (Number(expensesTotal) || 0),
  )
}

export function remainingDebt(invoice) {
  return roundTnd((Number(invoice.amount) || 0) - (Number(invoice.paid) || 0))
}

export const LOW_STOCK_THRESHOLD = 5

export function stockStatus(product) {
  const quantity = Number(product.quantity) || 0
  if (quantity <= 0) return 'out'
  const threshold = Math.max(LOW_STOCK_THRESHOLD, Number(product.minQuantity) || 0)
  return quantity <= threshold ? 'low' : 'ok'
}
