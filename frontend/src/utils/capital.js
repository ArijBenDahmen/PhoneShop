// capital (ras el mel) : prix d'achat × quantité des articles en stock
export function stockCapital(products = []) {
  let total = 0
  let missing = 0
  for (const product of products) {
    const quantity = Number(product.quantity) || 0
    if (quantity <= 0) continue
    if (product.purchasePricePending || !Number(product.purchasePrice)) missing += 1
    total += quantity * (Number(product.purchasePrice) || 0)
  }
  return { total: Math.round(total * 1000) / 1000, missing }
}
