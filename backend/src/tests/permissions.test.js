import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import bcrypt from 'bcryptjs'
import dotenv from 'dotenv'

dotenv.config()

function testUri(uri) {
  if (!uri) throw new Error('MONGODB_URI manquant')
  return uri.replace(/\/([^/?]+)(\?|$)/, '/phoneshop_permissions_test$2')
}

process.env.MONGODB_URI = testUri(process.env.MONGODB_URI)
process.env.JWT_SECRET = process.env.JWT_SECRET || 'permissions-test-secret'

const { createApp } = await import('../app.js')
const { connectDb, disconnectDb } = await import('../db/connection.js')
const { Product, Sale, Setting, StockMovement, Store, User } = await import('../db/models.js')

const STORE_ID = 'st_perm_shop'
const OWNER_PASSWORD = 'OwnerPass12'
const STAFF_PASSWORD = 'StaffPass12'

let server
let baseUrl

async function cleanup() {
  const filter = { storeId: STORE_ID }
  await Promise.all([
    User.deleteMany({ $or: [filter, { username: { $in: ['OwnerPerm', 'StaffPerm'] } }] }),
    Product.deleteMany(filter),
    Sale.deleteMany(filter),
    StockMovement.deleteMany(filter),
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
    name: 'Boutique Permissions',
    city: 'Tunis',
    phone: '',
    status: 'active',
    subscriptionEndsAt: '2027-12-31',
  })
  await Setting.create({
    _id: STORE_ID,
    storeId: STORE_ID,
    shopName: 'Boutique Permissions',
    city: 'Tunis',
    phone: '',
    currency: 'TND',
    language: 'fr',
  })
  await User.create({
    _id: 'u_perm_owner',
    storeId: STORE_ID,
    username: 'OwnerPerm',
    name: 'OwnerPerm',
    passwordHash: await bcrypt.hash(OWNER_PASSWORD, 10),
    role: 'owner',
  })
  await User.create({
    _id: 'u_perm_staff',
    storeId: STORE_ID,
    username: 'StaffPerm',
    name: 'StaffPerm',
    passwordHash: await bcrypt.hash(STAFF_PASSWORD, 10),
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

test('un employé ne voit pas le prix d’achat, le bénéfice ni les rapports', async () => {
  const owner = await login('OwnerPerm', OWNER_PASSWORD)
  assert.equal(owner.status, 200)
  const created = await api(owner.body.token, '/api/products', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Coque test',
      category: 'accessory',
      purchasePrice: 12,
      salePrice: 25,
      quantity: 4,
    }),
  })
  assert.equal(created.status, 201)
  assert.equal(created.body.purchasePrice, 12)

  const staff = await login('StaffPerm', STAFF_PASSWORD)
  assert.equal(staff.status, 200)

  const products = await api(staff.body.token, '/api/products')
  assert.equal(products.status, 200)
  assert.equal(products.body[0].salePrice, 25)
  assert.equal(products.body[0].purchasePrice, undefined)
  assert.equal(products.body[0].stockValue, undefined)

  const reports = await api(staff.body.token, '/api/reports/summary')
  assert.equal(reports.status, 403)

  const stats = await api(staff.body.token, '/api/dashboard/stats')
  assert.equal(stats.status, 200)
  assert.equal(stats.body.estimatedProfit, undefined)
  assert.equal(stats.body.expenses, undefined)
  assert.equal(stats.body.supplierDebts, undefined)
})

test('un employé ne peut pas modifier le catalogue, le stock, les paramètres ni annuler une vente', async () => {
  const staff = await login('StaffPerm', STAFF_PASSWORD)
  const owner = await login('OwnerPerm', OWNER_PASSWORD)
  const products = await api(owner.body.token, '/api/products')
  const productId = products.body[0].id

  const create = await api(staff.body.token, '/api/products', {
    method: 'POST',
    body: JSON.stringify({ name: 'Ajout employé', category: 'accessory', salePrice: 2, quantity: 1 }),
  })
  assert.equal(create.status, 201)
  assert.equal(create.body.purchasePrice, undefined)
  assert.equal(create.body.purchasePricePending, true)

  const update = await api(staff.body.token, `/api/products/${productId}`, {
    method: 'PUT',
    body: JSON.stringify({ name: 'Hack', category: 'accessory', purchasePrice: 1, salePrice: 2 }),
  })
  assert.equal(update.status, 403)

  const movement = await api(staff.body.token, '/api/stock/movements', {
    method: 'POST',
    body: JSON.stringify({ productId, type: 'in', quantity: 1, reason: 'test' }),
  })
  assert.equal(movement.status, 403)

  const settings = await api(staff.body.token, '/api/settings', {
    method: 'PUT',
    body: JSON.stringify({ shopName: 'Hack' }),
  })
  assert.equal(settings.status, 403)

  const sale = await api(staff.body.token, '/api/sales', {
    method: 'POST',
    body: JSON.stringify({
      items: [{ productId, qty: 1, price: 25 }],
      amountReceived: 25,
    }),
  })
  assert.equal(sale.status, 201)
  assert.equal(sale.body.cost, undefined)
  assert.equal(sale.body.profit, undefined)
  assert.equal(sale.body.items[0].cost, undefined)

  const cancel = await api(staff.body.token, `/api/sales/${sale.body.id}/cancel`, {
    method: 'PATCH',
    body: JSON.stringify({ reason: 'erreur' }),
  })
  assert.equal(cancel.status, 403)

  const discounted = await api(staff.body.token, '/api/sales', {
    method: 'POST',
    body: JSON.stringify({
      items: [{ productId, qty: 1, price: 20, discount: 1 }],
      discount: 1,
      amountReceived: 20,
    }),
  })
  assert.equal(discounted.status, 403)
})

test('le propriétaire gère un employé, sans pouvoir en ajouter un', async () => {
  const owner = await login('OwnerPerm', OWNER_PASSWORD)
  const staff = await login('StaffPerm', STAFF_PASSWORD)

  const add = await api(owner.body.token, '/api/users', {
    method: 'POST',
    body: JSON.stringify({ name: 'Nouveau', password: 'TempPass12' }),
  })
  assert.equal(add.status, 403)
  assert.equal(add.body.code, 'SUPERADMIN_REQUIRED')

  const staffList = await api(staff.body.token, '/api/users')
  assert.equal(staffList.status, 403)

  const shortPassword = await api(owner.body.token, '/api/users/u_perm_staff/password', {
    method: 'PATCH',
    body: JSON.stringify({ password: 'short' }),
  })
  assert.equal(shortPassword.status, 400)

  const changed = await api(owner.body.token, '/api/users/u_perm_staff/password', {
    method: 'PATCH',
    body: JSON.stringify({ password: 'NewStaff12' }),
  })
  assert.equal(changed.status, 200)
  assert.equal(changed.body.mustChangePassword, true)

  const oldLogin = await login('StaffPerm', STAFF_PASSWORD)
  assert.equal(oldLogin.status, 401)
  const newLogin = await login('StaffPerm', 'NewStaff12')
  assert.equal(newLogin.status, 200)

  const disabled = await api(owner.body.token, '/api/users/u_perm_staff/active', {
    method: 'PATCH',
    body: JSON.stringify({ active: false }),
  })
  assert.equal(disabled.status, 200)
  assert.equal(disabled.body.active, false)

  const blockedSession = await api(newLogin.body.token, '/api/products')
  assert.equal(blockedSession.status, 403)
  assert.equal(blockedSession.body.code, 'ACCOUNT_DISABLED')

  const blockedLogin = await login('StaffPerm', 'NewStaff12')
  assert.equal(blockedLogin.status, 403)
  assert.equal(blockedLogin.body.code, 'ACCOUNT_DISABLED')

  const enabled = await api(owner.body.token, '/api/users/u_perm_staff/active', {
    method: 'PATCH',
    body: JSON.stringify({ active: true }),
  })
  assert.equal(enabled.status, 200)
  const restored = await login('StaffPerm', 'NewStaff12')
  assert.equal(restored.status, 200)
})
