import { Router } from 'express'
import { listExpenses, listInvoices, listProducts, listPurchases, listRepairs, listSales } from '../db/queries.js'
import { asyncHandler } from '../utils/http.js'
import { isSameMonth } from '../utils/dates.js'
import { estimatedProfit, remainingDebt, repairAmount, stockStatus } from '../utils/money.js'

const router = Router()

function sumBy(items, getter) {
  return items.reduce((total, item) => total + (Number(getter(item)) || 0), 0)
}

router.get(
  '/summary',
  asyncHandler(async (req, res) => {
    const now = req.query.month ? new Date(`${req.query.month}-01`) : new Date()
    const [allSales, allExpenses, allPurchases, allRepairs, products, invoices] = await Promise.all([
      listSales(),
      listExpenses(),
      listPurchases(),
      listRepairs(),
      listProducts(),
      listInvoices(),
    ])
    const sales = allSales.filter((sale) => !sale.cancelled && isSameMonth(sale.date, now))
    const expenses = allExpenses.filter((expense) => isSameMonth(expense.date, now))
    const purchases = allPurchases.filter((purchase) => isSameMonth(purchase.date, now))
    const repairs = allRepairs.filter((repair) => isSameMonth(repair.date, now))

    const salesTotal = sumBy(sales, (sale) => sale.total)
    const costTotal = sumBy(sales, (sale) => sale.cost)
    const expensesTotal = sumBy(expenses, (expense) => expense.amount)
    const activeRepairs = repairs.filter((repair) => repair.status !== 'cancelled')
    const repairsTotal = sumBy(activeRepairs, repairAmount)

    res.json({
      month: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`,
      salesCount: sales.length,
      salesTotal,
      repairsTotal,
      collections:
        sumBy(sales, (sale) => sale.paid) +
        sumBy(
          activeRepairs.filter((repair) => repair.status === 'delivered'),
          repairAmount,
        ),
      purchasesTotal: sumBy(purchases, (purchase) => purchase.amount),
      expensesTotal,
      estimatedProfit: estimatedProfit({ salesTotal, costTotal, expensesTotal, repairsTotal }),
      repairsCount: repairs.length,
      lowStock: products.filter((product) => stockStatus(product) === 'low').length,
      supplierDebts: sumBy(invoices, remainingDebt),
    })
  }),
)

export default router
