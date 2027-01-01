import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import dotenv from 'dotenv'
import { mapProduct } from '../db/mappers.js'
import { stockStatus } from '../utils/money.js'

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

test('stock faible de 1 à 5 inclus, même pour les anciens produits', () => {
  for (const minQuantity of [undefined, 0, 2, 5]) {
    for (const [quantity, expected] of [[0, 'out'], [1, 'low'], [4, 'low'], [5, 'low'], [6, 'ok']]) {
      const row = { quantity, minQuantity }
      assert.equal(stockStatus(row), expected)
      assert.equal(mapProduct(row).stockStatus, expected)
      assert.equal(mapProduct(row).minQuantity, 5)
    }
  }
  assert.equal(stockStatus({ quantity: 8, minQuantity: 8 }), 'low')
  assert.equal(stockStatus({ quantity: 9, minQuantity: 8 }), 'ok')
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
