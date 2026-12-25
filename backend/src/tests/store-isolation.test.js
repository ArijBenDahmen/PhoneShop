import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import bcrypt from 'bcryptjs'
import dotenv from 'dotenv'

dotenv.config()

function isolationUri(uri) {
  if (!uri) throw new Error('MONGODB_URI manquant')
  return uri.replace(/\/([^/?]+)(\?|$)/, '/phoneshop_isolation_test$2')
}

process.env.MONGODB_URI = isolationUri(process.env.MONGODB_URI)
process.env.JWT_SECRET = process.env.JWT_SECRET || 'isolation-test-secret'

const { createApp } = await import('../app.js')
const { connectDb, disconnectDb } = await import('../db/connection.js')
const {
  Client,
  Expense,
  Invoice,
  Notification,
  Product,
  Purchase,
  Repair,
  Sale,
  Setting,
  StockMovement,
  Store,
  Supplier,
  User,
} = await import('../db/models.js')

const STORE_A = 'st_iso_a'
const STORE_B = 'st_iso_b'
const PASSWORD = 'IsoTest123'

let server
let baseUrl

async function cleanup() {
  const filter = { storeId: { $in: [STORE_A, STORE_B] } }
  await Promise.all([
    User.deleteMany(filter),
    Product.deleteMany(filter),
    StockMovement.deleteMany(filter),
    Client.deleteMany(filter),
    Supplier.deleteMany(filter),
    Sale.deleteMany(filter),
    Repair.deleteMany(filter),
    Purchase.deleteMany(filter),
    Invoice.deleteMany(filter),
    Expense.deleteMany(filter),
    Notification.deleteMany(filter),
    Setting.deleteMany({ $or: [{ storeId: { $in: [STORE_A, STORE_B] } }, { _id: { $in: [STORE_A, STORE_B] } }] }),
    Store.deleteMany({ _id: { $in: [STORE_A, STORE_B] } }),
  ])
}

async function createStore(storeId, name, adminName) {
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
    username: adminName,
    name: adminName,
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
  assert.equal(response.status, 200)
  return response.json()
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
  const body = text ? JSON.parse(text) : null
  return { status: response.status, body }
}

before(async () => {
  await connectDb()
  await cleanup()
  await createStore(STORE_A, 'Boutique A', 'AdminIsoA')
  await createStore(STORE_B, 'Boutique B', 'AdminIsoB')
  await Promise.all([
    Product.syncIndexes(),
    Sale.syncIndexes(),
    Repair.syncIndexes(),
    Purchase.syncIndexes(),
    Invoice.syncIndexes(),
  ])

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

test('A ne peut ni lire ni modifier les données de B', async () => {
  const sessionA = await login('AdminIsoA')
  const sessionB = await login('AdminIsoB')

  const productB = await api(sessionB.token, '/api/products', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Produit secret B',
      category: 'accessory',
      purchasePrice: 10,
      salePrice: 20,
      quantity: 3,
      barcode: '6191999000001',
      reference: 'REF-ISO-B',
      storeId: STORE_A,
    }),
  })
  assert.equal(productB.status, 201)
  assert.equal(productB.body.name, 'Produit secret B')

  const clientB = await api(sessionB.token, '/api/clients', {
    method: 'POST',
    body: JSON.stringify({ name: 'Client B', phone: '20000000' }),
  })
  assert.equal(clientB.status, 201)

  const supplierB = await api(sessionB.token, '/api/suppliers', {
    method: 'POST',
    body: JSON.stringify({ name: 'Fournisseur B' }),
  })
  assert.equal(supplierB.status, 201)

  const expenseB = await api(sessionB.token, '/api/expenses', {
    method: 'POST',
    body: JSON.stringify({
      label: 'Dépense B',
      category: 'supplies',
      amount: 15,
      date: '2026-12-25',
    }),
  })
  assert.equal(expenseB.status, 201)

  const repairB = await api(sessionB.token, '/api/repairs', {
    method: 'POST',
    body: JSON.stringify({
      clientId: clientB.body.id,
      device: 'Téléphone B',
      issue: 'Écran',
      estimatedCost: 80,
    }),
  })
  assert.equal(repairB.status, 201)

  const saleB = await api(sessionB.token, '/api/sales', {
    method: 'POST',
    body: JSON.stringify({
      items: [{ productId: productB.body.id, qty: 1 }],
      amountReceived: 20,
    }),
  })
  assert.equal(saleB.status, 201)

  const productA = await api(sessionA.token, '/api/products', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Produit A',
      category: 'accessory',
      purchasePrice: 8,
      salePrice: 18,
      quantity: 2,
      barcode: '6191999000001',
      reference: 'REF-ISO-B',
    }),
  })
  assert.equal(productA.status, 201)

  const listed = await api(sessionA.token, '/api/products')
  assert.equal(listed.status, 200)
  assert.equal(listed.body.some((row) => row.id === productB.body.id), false)
  assert.equal(listed.body.some((row) => row.id === productA.body.id), true)

  const reads = [
    `/api/products/${productB.body.id}`,
    `/api/clients/${clientB.body.id}`,
    `/api/suppliers/${supplierB.body.id}`,
    `/api/expenses/${expenseB.body.id}`,
    `/api/repairs/${repairB.body.id}`,
    `/api/sales/${saleB.body.id}`,
  ]
  for (const path of reads) {
    const result = await api(sessionA.token, path)
    assert.equal(result.status, 404, path)
  }

  const updates = [
    ['PUT', `/api/products/${productB.body.id}`, { name: 'Hack', category: 'accessory', purchasePrice: 1, salePrice: 2 }],
    ['PUT', `/api/clients/${clientB.body.id}`, { name: 'Hack' }],
    ['PUT', `/api/suppliers/${supplierB.body.id}`, { name: 'Hack' }],
    ['PUT', `/api/expenses/${expenseB.body.id}`, { label: 'Hack', category: 'supplies', amount: 1, date: '2026-12-25' }],
    ['PUT', `/api/repairs/${repairB.body.id}`, { device: 'Hack', issue: 'Hack' }],
    ['PATCH', `/api/sales/${saleB.body.id}/payment`, { paid: 1 }],
    ['PATCH', `/api/repairs/${repairB.body.id}/status`, { status: 'cancelled' }],
  ]
  for (const [method, path, body] of updates) {
    const result = await api(sessionA.token, path, { method, body: JSON.stringify(body) })
    assert.equal(result.status, 404, `${method} ${path}`)
  }

  const deletes = [
    `/api/clients/${clientB.body.id}`,
    `/api/suppliers/${supplierB.body.id}`,
    `/api/expenses/${expenseB.body.id}`,
    `/api/products/${productB.body.id}`,
  ]
  for (const path of deletes) {
    const result = await api(sessionA.token, path, { method: 'DELETE' })
    assert.equal(result.status, 404, path)
  }

  const stillB = await api(sessionB.token, `/api/products/${productB.body.id}`)
  assert.equal(stillB.status, 200)
  assert.equal(stillB.body.name, 'Produit secret B')

  const statsA = await api(sessionA.token, '/api/dashboard/stats')
  assert.equal(statsA.status, 200)
  assert.equal(statsA.body.salesToday, 0)

  const settingsA = await api(sessionA.token, '/api/settings', {
    method: 'PUT',
    body: JSON.stringify({ shopName: 'Boutique A isolee', storeId: STORE_B }),
  })
  assert.equal(settingsA.status, 200)
  const settingsB = await api(sessionB.token, '/api/settings')
  assert.equal(settingsB.body.shopName, 'Boutique B')
})
