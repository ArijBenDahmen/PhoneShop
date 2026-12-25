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

export function repairAmount(repair) {
  if (!repair || repair.status === 'cancelled') return 0
  return roundTnd(repair.finalCost ?? repair.estimatedCost ?? 0)
}

export function estimatedProfit({ salesTotal, costTotal, expensesTotal, repairsTotal = 0 }) {
  return roundTnd(
    (Number(salesTotal) || 0) + (Number(repairsTotal) || 0) - (Number(costTotal) || 0) - (Number(expensesTotal) || 0),
  )
}

export function stockStatus(product) {
  if ((product.quantity || 0) <= 0) return 'out'
  if ((product.quantity || 0) <= (product.minQuantity || 0)) return 'low'
  return 'ok'
}
