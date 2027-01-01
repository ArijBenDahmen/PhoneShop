export function isOwner(user) {
  return user?.role === 'owner' || user?.role === 'admin'
}

export function publicProduct(product, user) {
  if (!product || isOwner(user)) return product
  const { purchasePrice, stockValue, ...rest } = product
  return rest
}

export function publicRepair(repair, user) {
  if (!repair || isOwner(user)) return repair
  const { partsCost, ...rest } = repair
  return rest
}

export function publicSale(sale, user) {
  if (!sale || isOwner(user)) return sale
  const { cost, profit, items, ...rest } = sale
  return {
    ...rest,
    items: (items || []).map(({ cost: _cost, ...item }) => item),
  }
}
