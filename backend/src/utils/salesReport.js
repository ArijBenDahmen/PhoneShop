import { monthKey, toInputDate } from './dates.js'
import { deliveryDate, repairAmount, repairProfit, roundTnd } from './money.js'

const KEYS = {
  day: (date) => toInputDate(date),
  month: (date) => monthKey(date),
  year: (date) => String(new Date(date).getFullYear()),
}

// nombre de lignes gardées dans le rapport (les plus récentes)
const LIMITS = { day: 31, month: 12, year: 20 }

function emptyRow(key) {
  return {
    key, sales: 0, units: 0, total: 0, salesProfit: 0,
    repairs: 0, repairsTotal: 0, repairsProfit: 0, expensesTotal: 0, profit: 0,
  }
}

export function buildSalesReport(allSales, { period = 'day', key, now = new Date(), repairs = [], expenses = [] } = {}) {
  const type = Object.hasOwn(KEYS, period) ? period : 'day'
  const selected = key || KEYS[type](now)
  const rows = new Map()
  const products = new Map()
  function rowFor(date) {
    const bucket = KEYS[type](date)
    if (!rows.has(bucket)) rows.set(bucket, emptyRow(bucket))
    return rows.get(bucket)
  }

  for (const sale of allSales) {
    if (sale.cancelled) continue
    const row = rowFor(sale.date)
    row.sales += 1
    row.total = roundTnd(row.total + (Number(sale.total) || 0))
    row.salesProfit = roundTnd(row.salesProfit + (Number(sale.total) || 0) - (Number(sale.cost) || 0))
    for (const item of sale.items || []) {
      const qty = Number(item.qty) || 0
      row.units += qty
      if (row.key !== selected) continue
      const id = item.productId || item.name
      const product = products.get(id) || { id, name: item.name, qty: 0, total: 0 }
      product.qty += qty
      product.total = roundTnd(product.total + (Number(item.lineTotal) || 0))
      products.set(id, product)
    }
  }

  for (const repair of repairs) {
    const date = deliveryDate(repair)
    if (!date) continue
    const row = rowFor(date)
    row.repairs += 1
    row.repairsTotal = roundTnd(row.repairsTotal + repairAmount(repair))
    row.repairsProfit = roundTnd(row.repairsProfit + repairProfit(repair))
  }
  for (const expense of expenses) {
    const row = rowFor(expense.date)
    row.expensesTotal = roundTnd(row.expensesTotal + (Number(expense.amount) || 0))
  }
  for (const row of rows.values()) {
    row.profit = roundTnd(row.salesProfit + row.repairsProfit - row.expensesTotal)
  }

  return {
    period: type,
    key: selected,
    summary: rows.get(selected) || emptyRow(selected),
    products: [...products.values()].sort((a, b) => b.qty - a.qty || b.total - a.total),
    rows: [...rows.values()].sort((a, b) => (a.key < b.key ? 1 : -1)).slice(0, LIMITS[type]),
  }
}
