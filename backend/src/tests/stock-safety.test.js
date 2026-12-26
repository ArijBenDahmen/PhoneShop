import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import dotenv from 'dotenv'

dotenv.config()
if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI manquant')

// base séparée : les vraies données ne sont jamais touchées
const uri = new URL(process.env.MONGODB_URI)
uri.pathname = '/phoneshop_stock_test'
process.env.MONGODB_URI = uri.toString()

const { connectDb, disconnectDb } = await import('../db/connection.js')
const { inTransaction } = await import('../db/transaction.js')
const { Product, StockMovement } = await import('../db/models.js')
const { applyStockChange } = await import('../utils/stock.js')
const { runWithStore } = await import('../tenant.js')

const STORE = 'st_stock_test'
const clean = () => Promise.all([Product.deleteMany({ storeId: STORE }), StockMovement.deleteMany({ storeId: STORE })])
const inStore = (fn) =>
  new Promise((resolve, reject) => runWithStore(STORE, () => fn().then(resolve, reject)))
const sell = (product) =>
  inTransaction(() => applyStockChange({ product, delta: -1, type: 'out', reason: 'sale', source: 'sale' }))
const create = (id, quantity) =>
  Product.create({ _id: id, storeId: STORE, sku: id, name: id, category: 'accessory', quantity })

before(async () => {
  await connectDb()
  await clean()
  await Promise.all([Product.init(), StockMovement.init()])
})
after(async () => {
  await clean()
  await disconnectDb()
})

test('des ventes simultanées ne vendent pas plus que le stock', async () => {
  const product = (await create('stk_a', 3)).toObject()
  const results = await inStore(() => Promise.allSettled(Array.from({ length: 6 }, () => sell(product))))
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 3)
  assert.equal((await Product.findById('stk_a').lean()).quantity, 0)
  assert.equal(await StockMovement.countDocuments({ productId: 'stk_a' }), 3)
})

test('une opération qui échoue ne modifie rien', async () => {
  const product = (await create('stk_b', 1)).toObject()
  await assert.rejects(
    inStore(() =>
      inTransaction(async () => {
        const args = { product, delta: -1, type: 'out', reason: 'sale', source: 'sale' }
        await applyStockChange(args)
        await applyStockChange(args)
      }),
    ),
  )
  assert.equal((await Product.findById('stk_b').lean()).quantity, 1)
  assert.equal(await StockMovement.countDocuments({ productId: 'stk_b' }), 0)
})
