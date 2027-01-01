function shelfCategory(category) {
  // Regrouper les variantes de « Téléphone » sans modifier la catégorie enregistrée.
  const key = (category || '').normalize('NFD').replace(/[\p{M}\s]/gu, '').toLowerCase()
  return key === 'telephone' || key === 'هاتف' || key === 'smartphone' ? 'smartphone' : category
}

export function indexProducts(products) {
  return products.map((product) => {
    const fields = [product.name, product.sku, product.reference, product.barcode, product.imei,
      ...(product.imeis || []), product.brand, product.model]
    return { product, category: shelfCategory(product.category), text: fields.filter(Boolean).join('\n').toLowerCase() }
  })
}

export function searchShelf(index, scan, category, limit = 24) {
  const query = scan.trim().toLowerCase()
  const shelf = []
  for (const { product, category: key, text } of index) {
    if (category && key !== category) continue
    if (query && !text.includes(query)) continue
    shelf.push(product)
    if (shelf.length === limit) break
  }
  return shelf
}
