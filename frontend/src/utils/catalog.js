const reasonKeys = {
  sale: 'catalog.reasonSale',
  purchase: 'catalog.reasonPurchase',
  product_create: 'catalog.reasonProductCreate',
  product_update: 'catalog.reasonProductUpdate',
  opening: 'catalog.reasonOpening',
  sale_cancel: 'catalog.reasonSaleCancel',
  stock_add: 'catalog.reasonStockAdd',
}

const sourceKeys = {
  sale: 'catalog.sourceSale',
  purchase: 'catalog.sourcePurchase',
  product: 'catalog.sourceProduct',
  manual: 'catalog.sourceManual',
}

export function movementReasonLabel(reason, t) {
  return reasonKeys[reason] ? t(reasonKeys[reason]) : reason
}

export function movementSourceLabel(source, t) {
  return sourceKeys[source] ? t(sourceKeys[source]) : source
}

export function stockStatusKey(status) {
  return status === 'ok' ? 'normal' : status
}

export function categoryLabel(category, t) {
  if (category === 'smartphone' || category === 'accessory') return t(`crud.${category}`)
  return category || '—'
}
