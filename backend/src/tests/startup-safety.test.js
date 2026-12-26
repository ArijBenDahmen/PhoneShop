import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import dotenv from 'dotenv'

dotenv.config()
if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI manquant')

const uri = new URL(process.env.MONGODB_URI)
uri.pathname = '/phoneshop_startup_test'
process.env.MONGODB_URI = uri.toString()

const { connectDb, disconnectDb } = await import('../db/connection.js')
const { ensureCatalogData } = await import('../db/seed.js')
const { Product, Store, User } = await import('../db/models.js')

const STORE = 'st_startup_test'
const PRODUCT = 'p_startup_keep'

async function clean() {
  await Promise.all([
    Product.deleteMany({ storeId: STORE }),
    User.deleteMany({ storeId: STORE }),
    Store.deleteMany({ _id: { $in: [STORE, 'store_demo'] } }),
  ])
}

before(async () => {
  await connectDb()
  await clean()
  await Store.create({ _id: STORE, name: 'Boutique Startup', status: 'active' })
  await User.create({
    _id: 'u_startup_keep',
    storeId: STORE,
    username: 'StartupOwner',
    name: 'StartupOwner',
    passwordHash: 'hash',
    role: 'owner',
  })
  await Product.create({
    _id: PRODUCT,
    storeId: STORE,
    sku: 'KEEP-1',
    name: 'Produit conservé',
    category: 'accessory',
    quantity: 4,
    purchasePrice: 10,
    salePrice: 20,
  })
})

after(async () => {
  await clean()
  await disconnectDb()
})

test('le démarrage ne supprime pas les données et n’ajoute pas de catalogue de démonstration', async () => {
  const beforeProducts = await Product.countDocuments()
  const beforeStores = await Store.countDocuments()
  const beforeUsers = await User.countDocuments()

  await ensureCatalogData()

  assert.equal(await Product.countDocuments(), beforeProducts)
  assert.equal(await Store.countDocuments(), beforeStores)
  assert.equal(await User.countDocuments(), beforeUsers)
  const kept = await Product.findById(PRODUCT).lean()
  assert.equal(kept?.name, 'Produit conservé')
  assert.equal(kept?.quantity, 4)
  assert.equal(await Store.findById('store_demo').lean(), null)
})
