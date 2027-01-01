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
  assert.deepEqual(day.summary, {
    key: '2026-12-29', sales: 2, units: 3, total: 45.5, profit: 30.5,
    salesProfit: 30.5, repairs: 0, repairsTotal: 0, repairsProfit: 0, expensesTotal: 0,
  })
  assert.equal(day.products[0].qty, 3)
  assert.equal(buildSalesReport(sales, { period: 'month', now }).summary.total, 145.5)
  const year = buildSalesReport(sales, { period: 'year', now })
  assert.deepEqual(year.rows.map((row) => row.key), ['2026', '2025'])
  assert.equal(buildSalesReport(sales, { period: 'day', key: '2020-01-01', now }).summary.sales, 0)
})

test('la marge des réparations est comptée à la livraison, même sans vente ce jour-là', () => {
  const repair = {
    date: '2025-12-31T11:00:00', deliveredAt: '2026-12-29T11:00:00',
    estimatedCost: 80, finalCost: 75, partsCost: 25.125, status: 'delivered',
  }
  const repairs = [repair, ...['ready', 'cancelled', 'pending', 'in_progress'].map((status) => ({ ...repair, status }))]
  const day = buildSalesReport(sales, { key: '2026-12-29', repairs })
  assert.equal(day.summary.repairs, 1)
  assert.equal(day.summary.repairsTotal, 75)
  assert.equal(day.summary.repairsProfit, 49.875)
  assert.equal(day.summary.profit, 80.375)
  assert.equal(day.summary.total, 45.5)
  assert.equal(day.summary.sales, 2)
  assert.equal(buildSalesReport([], { period: 'year', key: '2025', repairs }).summary.profit, 0)
  for (const [period, key] of [['day', '2026-12-29'], ['month', '2026-12'], ['year', '2026']]) {
    const report = buildSalesReport([], { period, key, repairs })
    assert.equal(report.summary.profit, 49.875)
    assert.equal(report.rows.length, 1)
    assert.equal(report.summary.units, 0)
    assert.deepEqual(report.products, [])
  }
})

test('anciennes livraisons, montant final nul et charges historiques', () => {
  const date = '2026-12-29T10:00:00'
  const repairs = [
    { date, status: 'delivered', estimatedCost: 40 },
    { date, status: 'delivered', estimatedCost: 90, finalCost: 0, partsCost: 5 },
  ]
  const { summary } = buildSalesReport([], { key: '2026-12-29', repairs, expenses: [{ date, amount: 2 }] })
  assert.equal(summary.repairsTotal, 40)
  assert.equal(summary.repairsProfit, 35)
  assert.equal(summary.profit, 33)
})
