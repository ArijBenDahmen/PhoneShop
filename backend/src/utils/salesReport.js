import { monthKey, toInputDate } from './dates.js'
import { roundTnd } from './money.js'

const KEYS = {
  day: (date) => toInputDate(date),
  month: (date) => monthKey(date),
  year: (date) => String(new Date(date).getFullYear()),
}

// nombre de lignes gardées dans le rapport (les plus récentes)
const LIMITS = { day: 31, month: 12, year: 20 }

function emptyRow(key) {
  return { key, sales: 0, units: 0, total: 0, profit: 0 }
}

export function buildSalesReport(allSales, { period = 'day', key, now = new Date() } = {}) {
  const type = KEYS[period] ? period : 'day'
  const selected = key || KEYS[type](now)
  const rows = new Map()
  const products = new Map()

  for (const sale of allSales) {
    if (sale.cancelled) continue
    const bucket = KEYS[type](sale.date)
    const row = rows.get(bucket) || emptyRow(bucket)
    row.sales += 1
    row.total = roundTnd(row.total + (Number(sale.total) || 0))
    row.profit = roundTnd(row.profit + (Number(sale.total) || 0) - (Number(sale.cost) || 0))
    for (const item of sale.items || []) {
      const qty = Number(item.qty) || 0
      row.units += qty
      if (bucket !== selected) continue
      const id = item.productId || item.name
      const product = products.get(id) || { id, name: item.name, qty: 0, total: 0 }
      product.qty += qty
      product.total = roundTnd(product.total + (Number(item.lineTotal) || 0))
      products.set(id, product)
    }
    rows.set(bucket, row)
  }

  return {
    period: type,
    key: selected,
    summary: rows.get(selected) || emptyRow(selected),
    products: [...products.values()].sort((a, b) => b.qty - a.qty || b.total - a.total),
    rows: [...rows.values()].sort((a, b) => (a.key < b.key ? 1 : -1)).slice(0, LIMITS[type]),
  }
}
