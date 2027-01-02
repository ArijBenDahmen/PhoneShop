export function roundTnd(amount) {
  return Math.round((Number(amount) || 0) * 1000) / 1000
}

export function repairAmount(repair) {
  if (!repair || repair.status === 'cancelled') return 0
  return roundTnd(repair.finalCost ?? repair.estimatedCost ?? 0)
}

export const LOW_STOCK_THRESHOLD = 5

export function stockStatus(product) {
  const quantity = Number(product.quantity) || 0
  if (quantity <= 0) return 'out'
  const threshold = Math.max(LOW_STOCK_THRESHOLD, Number(product.minQuantity) || 0)
  return quantity <= threshold ? 'low' : 'ok'
}
