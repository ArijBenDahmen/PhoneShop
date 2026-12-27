import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import bcrypt from 'bcryptjs'
import dotenv from 'dotenv'

dotenv.config()

function testUri(uri) {
  if (!uri) throw new Error('MONGODB_URI manquant')
  return uri.replace(/\/([^/?]+)(\?|$)/, '/phoneshop_catalog_test$2')
}

process.env.MONGODB_URI = testUri(process.env.MONGODB_URI)
process.env.JWT_SECRET = process.env.JWT_SECRET || 'catalog-test-secret'

const { createApp } = await import('../app.js')
const { connectDb, disconnectDb } = await import('../db/connection.js')
const { Product, Setting, StockMovement, Store, User } = await import('../db/models.js')

const STORE_A = 'st_cat_a'
const STORE_B = 'st_cat_b'
const PASSWORD = 'CatalogPass1'

let server
let baseUrl

async function cleanup() {
  const filter = { storeId: { $in: [STORE_A, STORE_B] } }
  await Promise.all([
    User.deleteMany({ $or: [filter, { username: { $in: ['OwnerCatA', 'StaffCatA', 'OwnerCatB'] } }] }),
    Product.deleteMany(filter),
    StockMovement.deleteMany(filter),
    Setting.deleteMany({ $or: [{ storeId: { $in: [STORE_A, STORE_B] } }, { _id: { $in: [STORE_A, STORE_B] } }] }),
    Store.deleteMany({ _id: { $in: [STORE_A, STORE_B] } }),
  ])
}

async function createStore(storeId, name) {
  await Store.create({
    _id: storeId,
    name,
    city: 'Tunis',
    phone: '',
    status: 'active',
    subscriptionEndsAt: '2027-12-31',
  })
  await Setting.create({
    _id: storeId,
    storeId,
    shopName: name,
    city: 'Tunis',
    phone: '',
    currency: 'TND',
    language: 'fr',
  })
  await User.create({
    _id: `u_${storeId}`,
    storeId,
    username: name,
    name,
    passwordHash: await bcrypt.hash(PASSWORD, 10),
    role: 'owner',
  })
}

async function login(name) {
  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, password: PASSWORD }),
  })
  const body = await response.json()
  return { status: response.status, body }
}

async function api(token, path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  })
  const text = await response.text()
  return { status: response.status, body: text ? JSON.parse(text) : null }
}

before(async () => {
  await connectDb()
  await cleanup()
  await createStore(STORE_A, 'OwnerCatA')
  await createStore(STORE_B, 'OwnerCatB')
  await User.create({
    _id: 'u_cat_staff',
    storeId: STORE_A,
    username: 'StaffCatA',
    name: 'StaffCatA',
    passwordHash: await bcrypt.hash(PASSWORD, 10),
    role: 'staff',
    active: true,
  })
  const app = createApp()
  server = await new Promise((resolve) => {
    const listener = app.listen(0, () => resolve(listener))
  })
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

after(async () => {
  await cleanup()
  if (server) {
    await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())))
  }
  await disconnectDb()
})

test('les catégories restent dans la boutique et un code ouvre le bon produit', async () => {
  const ownerA = await login('OwnerCatA')
  const ownerB = await login('OwnerCatB')
  assert.equal(ownerA.status, 200)

  const category = await api(ownerA.body.token, '/api/products/categories', {
    method: 'POST',
    body: JSON.stringify({ name: 'Trottinettes' }),
  })
  assert.equal(category.status, 201)
  assert.equal(category.body.name, 'Trottinettes')

  const created = await api(ownerA.body.token, '/api/products', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Trottinette rouge',
      category: 'Trottinettes',
      purchasePrice: 100,
      salePrice: 180,
      quantity: 1,
      barcode: '6191999000123',
      imei: '356938035643809',
    }),
  })
  assert.equal(created.status, 201)
  assert.equal(created.body.category, 'Trottinettes')

  const otherStore = await api(ownerB.body.token, '/api/products/categories')
  assert.equal(otherStore.body.includes('Trottinettes'), false)
  const hidden = await api(ownerB.body.token, '/api/products/lookup?code=6191999000123')
  assert.equal(hidden.body.found, false)

  const byBarcode = await api(ownerA.body.token, '/api/products/lookup?code=6191999000123')
  const byImei = await api(ownerA.body.token, '/api/products/lookup?code=356938035643809')
  assert.equal(byBarcode.body.found, true)
  assert.equal(byBarcode.body.product.id, created.body.id)
  assert.equal(byImei.body.product.name, 'Trottinette rouge')
})

test('un employé ajoute un produit sans prix d’achat et une photo trop lourde est refusée', async () => {
  const staff = await login('StaffCatA')
  const created = await api(staff.body.token, '/api/products', {
    method: 'POST',
    body: JSON.stringify({ name: 'Coque bleue', category: 'Coques', salePrice: 15, quantity: 3 }),
  })
  assert.equal(created.status, 201)
  assert.equal(created.body.purchasePricePending, true)
  assert.equal(created.body.purchasePrice, undefined)

  const owner = await login('OwnerCatA')
  const listed = await api(owner.body.token, '/api/products')
  const row = listed.body.find((item) => item.name === 'Coque bleue')
  assert.equal(row.purchasePricePending, true)
  assert.equal(row.purchasePrice, 0)

  const changed = await api(staff.body.token, `/api/products/${row.id}`, {
    method: 'PUT',
    body: JSON.stringify({ name: 'Hack', category: 'Coques', salePrice: 1 }),
  })
  assert.equal(changed.status, 403)

  const removed = await api(staff.body.token, `/api/products/${row.id}`, { method: 'DELETE' })
  assert.equal(removed.status, 403)

  const photo = `data:image/jpeg;base64,${Buffer.from('x'.repeat(21 * 1024)).toString('base64')}`
  const tooBig = await api(owner.body.token, '/api/products', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Photo lourde',
      category: 'accessory',
      purchasePrice: 1,
      salePrice: 2,
      quantity: 1,
      photo,
    }),
  })
  assert.equal(tooBig.status, 400)
  assert.equal(tooBig.body.code, 'PHOTO_TOO_LARGE')
})
