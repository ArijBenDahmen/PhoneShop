import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import bcrypt from 'bcryptjs'
import dotenv from 'dotenv'

dotenv.config()

function testUri(uri) {
  if (!uri) throw new Error('MONGODB_URI manquant')
  return uri.replace(/\/([^/?]+)(\?|$)/, '/phoneshop_superadmin_test$2')
}

process.env.MONGODB_URI = testUri(process.env.MONGODB_URI)
process.env.JWT_SECRET = process.env.JWT_SECRET || 'superadmin-test-secret'

const { createApp } = await import('../app.js')
const { connectDb, disconnectDb } = await import('../db/connection.js')
const { Setting, Store, User } = await import('../db/models.js')

const STORE_ID = 'st_sa_shop'
const PASSWORD = 'ShopAdmin123'
const SUPER_PASSWORD = 'SuperAdmin123'

let server
let baseUrl

async function cleanup() {
  await Promise.all([
    User.deleteMany({ $or: [{ storeId: STORE_ID }, { role: 'superadmin' }, { username: { $in: ['AdminSaShop', 'SuperAdminTest'] } }] }),
    Setting.deleteMany({ $or: [{ storeId: STORE_ID }, { _id: STORE_ID }] }),
    Store.deleteMany({ _id: STORE_ID }),
  ])
}

async function login(name, password) {
  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, password }),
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
  await Store.create({
    _id: STORE_ID,
    name: 'Boutique Droits',
    city: 'Sfax',
    phone: '74000000',
    status: 'active',
    subscriptionEndsAt: '2027-12-31',
  })
  await Setting.create({
    _id: STORE_ID,
    storeId: STORE_ID,
    shopName: 'Boutique Droits',
    city: 'Sfax',
    phone: '74000000',
    currency: 'TND',
    language: 'fr',
  })
  await User.create({
    _id: 'u_sa_shop',
    storeId: STORE_ID,
    username: 'AdminSaShop',
    name: 'AdminSaShop',
    passwordHash: await bcrypt.hash(PASSWORD, 10),
    role: 'owner',
  })
  await User.create({
    _id: 'u_sa_root',
    username: 'SuperAdminTest',
    name: 'SuperAdminTest',
    passwordHash: await bcrypt.hash(SUPER_PASSWORD, 10),
    role: 'superadmin',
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

test('un admin de boutique ne peut pas appeler les routes superadmin', async () => {
  const session = await login('AdminSaShop', PASSWORD)
  assert.equal(session.status, 200)
  const stats = await api(session.body.token, '/api/superadmin/stats')
  const stores = await api(session.body.token, '/api/superadmin/stores')
  assert.equal(stats.status, 403)
  assert.equal(stores.status, 403)
})

test('le superadmin ne voit pas les ventes ni les clients', async () => {
  const session = await login('SuperAdminTest', SUPER_PASSWORD)
  assert.equal(session.status, 200)
  const sales = await api(session.body.token, '/api/sales')
  const clients = await api(session.body.token, '/api/clients')
  const dashboard = await api(session.body.token, '/api/dashboard/stats')
  assert.equal(sales.status, 403)
  assert.equal(clients.status, 403)
  assert.equal(dashboard.status, 403)

  const stats = await api(session.body.token, '/api/superadmin/stats')
  assert.equal(stats.status, 200)
  assert.equal(typeof stats.body.active, 'number')
})

test('une boutique suspendue ou expirée est bloquée par le backend', async () => {
  await Store.findByIdAndUpdate(STORE_ID, { status: 'suspended' })
  const suspended = await login('AdminSaShop', PASSWORD)
  assert.equal(suspended.status, 403)
  assert.match(suspended.body.message, /suspendue/)

  await Store.findByIdAndUpdate(STORE_ID, { status: 'active', subscriptionEndsAt: '2020-01-01' })
  const expired = await login('AdminSaShop', PASSWORD)
  assert.equal(expired.status, 403)
  assert.match(expired.body.message, /expiré/)

  await Store.findByIdAndUpdate(STORE_ID, { status: 'active', subscriptionEndsAt: '2027-12-31' })
})

test('un responsable de boutique ne peut pas ajouter un utilisateur', async () => {
  const session = await login('AdminSaShop', PASSWORD)
  assert.equal(session.status, 200)
  const created = await api(session.body.token, '/api/users', {
    method: 'POST',
    body: JSON.stringify({ name: 'FauxSuper', password: 'TempPass12', role: 'superadmin' }),
  })
  assert.equal(created.status, 403)
})

test('le superadmin peut ajouter un utilisateur de boutique', async () => {
  const shop = await login('AdminSaShop', PASSWORD)
  const blocked = await api(shop.body.token, `/api/superadmin/stores/${STORE_ID}/users`, {
    method: 'POST',
    body: JSON.stringify({ name: 'VendeurSa', temporaryPassword: 'TempPass12' }),
  })
  assert.equal(blocked.status, 403)

  const session = await login('SuperAdminTest', SUPER_PASSWORD)
  assert.equal(session.status, 200)
  const created = await api(session.body.token, `/api/superadmin/stores/${STORE_ID}/users`, {
    method: 'POST',
    body: JSON.stringify({ name: 'VendeurSa', temporaryPassword: 'TempPass12' }),
  })
  assert.equal(created.status, 201)
  assert.equal(created.body.role, 'staff')
  assert.equal(created.body.mustChangePassword, true)

  const listed = await api(session.body.token, `/api/superadmin/stores/${STORE_ID}/users`)
  assert.equal(listed.status, 200)
  assert.equal(listed.body.some((row) => row.name === 'VendeurSa' && row.role === 'staff'), true)
  await User.deleteMany({ username: 'VendeurSa' })
})
