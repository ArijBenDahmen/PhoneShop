import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildSalesReport } from '../utils/salesReport.js'

const sale = (date, total, cost, qty, extra = {}) => ({
  date, total, cost, items: [{ productId: 'p1', name: 'Coque', qty, lineTotal: total }], ...extra,
})
const sales = [
  sale('2026-12-29T10:00:00', 30, 10, 2),
  sale('2026-12-29T15:00:00', 15.5, 5, 1),
  sale('2026-12-01T10:00:00', 100, 60, 1),
  sale('2025-06-10T10:00:00', 40, 20, 4),
  sale('2026-12-29T16:00:00', 999, 1, 9, { cancelled: true }),
]

test('ventes par jour, par mois et par an, sans les ventes annulées', () => {
  const now = new Date('2026-12-29T18:00:00')
  const day = buildSalesReport(sales, { period: 'day', now })
  assert.deepEqual(day.summary, { key: '2026-12-29', sales: 2, units: 3, total: 45.5, profit: 30.5 })
  assert.equal(day.products[0].qty, 3)
  assert.equal(buildSalesReport(sales, { period: 'month', now }).summary.total, 145.5)
  const year = buildSalesReport(sales, { period: 'year', now })
  assert.deepEqual(year.rows.map((row) => row.key), ['2026', '2025'])
  assert.equal(buildSalesReport(sales, { period: 'day', key: '2020-01-01', now }).summary.sales, 0)
})
