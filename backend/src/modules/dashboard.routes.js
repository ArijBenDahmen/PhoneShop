import { Router } from 'express'
import { listExpenses, listInvoices, listProducts, listRepairs, listSales } from '../db/queries.js'
import { asyncHandler } from '../utils/http.js'
import { addDays, endOfDay, isSameDay, isSameMonth, monthKey, startOfDay, toInputDate, weekKey } from '../utils/dates.js'
import { deliveryDate, estimatedProfit, remainingDebt, repairAmount, repairProfit, roundTnd, stockStatus } from '../utils/money.js'
import { isOwner } from '../utils/permissions.js'
import { requireOwner } from '../middleware/auth.js'
import { buildSalesReport } from '../utils/salesReport.js'

const router = Router()

function sumBy(items, getter) {
  return items.reduce((total, item) => total + (Number(getter(item)) || 0), 0)
}

function inRange(date, from, to) {
  const value = new Date(date).getTime()
  return value >= startOfDay(from).getTime() && value <= endOfDay(to).getTime()
}

router.get(
  '/stats',
  asyncHandler(async (req, res) => {
    const now = new Date()
    const owner = isOwner(req.user)
    const [sales, expenses, products, repairs, invoices] = await Promise.all([
      listSales(),
      owner ? listExpenses() : Promise.resolve([]),
      listProducts(),
      listRepairs(),
      owner ? listInvoices() : Promise.resolve([]),
    ])

    const activeSales = sales.filter((sale) => !sale.cancelled)
    const salesToday = activeSales.filter((sale) => isSameDay(sale.date, now))
    const salesMonth = activeSales.filter((sale) => isSameMonth(sale.date, now))
    const expensesMonth = expenses.filter((expense) => isSameMonth(expense.date, now))
    const repairsMonth = repairs.filter((repair) => deliveryDate(repair) && isSameMonth(deliveryDate(repair), now))
    const repairsToday = repairsMonth.filter((repair) => isSameDay(deliveryDate(repair), now))

    const salesTodayTotal = sumBy(salesToday, (sale) => sale.total)
    const salesMonthTotal = sumBy(salesMonth, (sale) => sale.total)
    const repairsTodayTotal = roundTnd(sumBy(repairsToday, repairAmount))
    const repairsMonthTotal = roundTnd(sumBy(repairsMonth, repairAmount))
    const collections = roundTnd(sumBy(salesMonth, (sale) => sale.paid) + repairsMonthTotal)
    const expensesTotal = sumBy(expensesMonth, (expense) => expense.amount)
    const costMonth = sumBy(salesMonth, (sale) => sale.cost)

    res.json({
      salesToday: salesTodayTotal,
      salesMonth: salesMonthTotal,
      repairsToday: repairsTodayTotal,
      repairsMonth: repairsMonthTotal,
      collections,
      expenses: owner ? expensesTotal : undefined,
      estimatedProfit: owner
        ? estimatedProfit({
            salesTotal: salesMonthTotal,
            costTotal: costMonth,
            expensesTotal,
            repairsProfit: sumBy(repairsMonth, repairProfit),
          })
        : undefined,
      productsCount: products.length,
      lowStock: products.filter((product) => stockStatus(product) === 'low').length,
      repairsInProgress: repairs.filter((repair) => ['pending', 'in_progress'].includes(repair.status)).length,
      supplierDebts: owner ? sumBy(invoices, remainingDebt) : undefined,
    })
  }),
)

router.get(
  '/sales-report',
  requireOwner,
  asyncHandler(async (req, res) => {
    const period = String(req.query.period || 'day')
    const key = /^\d{4}(-\d{2}){0,2}$/.test(req.query.key || '') ? req.query.key : undefined
    const [sales, repairs, expenses] = await Promise.all([listSales(), listRepairs(), listExpenses()])
    res.json(buildSalesReport(sales, { period, key, repairs, expenses }))
  }),
)

router.get(
  '/sales-chart',
  asyncHandler(async (req, res) => {
    const period = req.query.period || 'day'
    const start = req.query.from ? startOfDay(req.query.from) : addDays(new Date(), -13)
    const end = req.query.to ? endOfDay(req.query.to) : endOfDay(new Date())
    const filtered = (await listSales()).filter((sale) => !sale.cancelled && inRange(sale.date, start, end))
    const buckets = new Map()

    if (period === 'day') {
      let cursor = startOfDay(start)
      while (cursor <= end) {
        buckets.set(toInputDate(cursor), 0)
        cursor = addDays(cursor, 1)
      }
      filtered.forEach((sale) => {
        const key = toInputDate(sale.date)
        buckets.set(key, (buckets.get(key) || 0) + sale.total)
      })
    } else if (period === 'week') {
      filtered.forEach((sale) => {
        const key = weekKey(sale.date)
        buckets.set(key, (buckets.get(key) || 0) + sale.total)
      })
    } else {
      filtered.forEach((sale) => {
        const key = monthKey(sale.date)
        buckets.set(key, (buckets.get(key) || 0) + sale.total)
      })
    }

    const points = [...buckets.entries()]
      .sort(([a], [b]) => (a > b ? 1 : -1))
      .map(([key, total]) => ({ key, total }))

    res.json(points)
  }),
)

router.get(
  '/alerts',
  asyncHandler(async (req, res) => {
    const now = new Date()
    const owner = isOwner(req.user)
    const [products, invoices, repairs] = await Promise.all([
      listProducts(),
      owner ? listInvoices() : Promise.resolve([]),
      listRepairs(),
    ])

    const lowStock = products
      .filter((product) => stockStatus(product) === 'low')
      .map((product) => ({
        id: `low-${product.id}`,
        type: 'lowStock',
        href: '/stock',
        payload: { name: product.name, qty: product.quantity },
      }))

    const outOfStock = products
      .filter((product) => stockStatus(product) === 'out')
      .map((product) => ({
        id: `out-${product.id}`,
        type: 'outOfStock',
        href: '/stock',
        payload: { name: product.name },
      }))

    const limit = addDays(now, 7)
    const dueInvoices = invoices
      .filter((invoice) => remainingDebt(invoice) > 0 && new Date(invoice.dueDate) <= limit)
      .map((invoice) => ({
        id: `inv-${invoice.id}`,
        type: 'invoiceDue',
        href: '/purchases',
        payload: { supplier: invoice.supplierName, date: invoice.dueDate, ref: invoice.reference },
      }))

    const readyDevices = repairs
      .filter((repair) => repair.status === 'ready')
      .map((repair) => ({
        id: `ready-${repair.id}`,
        type: 'deviceReady',
        href: '/repairs',
        payload: { device: repair.device, client: repair.clientName },
      }))

    res.json([...outOfStock, ...lowStock, ...dueInvoices, ...readyDevices])
  }),
)

export default router
