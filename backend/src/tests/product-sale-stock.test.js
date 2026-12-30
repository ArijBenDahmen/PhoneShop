import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import bcrypt from 'bcryptjs'
import dotenv from 'dotenv'

dotenv.config()

function testUri(uri) {
  if (!uri) throw new Error('MONGODB_URI manquant')
  return uri.replace(/\/([^/?]+)(\?|$)/, '/phoneshop_sale_stock_test$2')
}

process.env.MONGODB_URI = testUri(process.env.MONGODB_URI)
process.env.JWT_SECRET = process.env.JWT_SECRET || 'sale-stock-test-secret'

const { createApp } = await import('../app.js')
const { connectDb, disconnectDb } = await import('../db/connection.js')
const { Client, Product, Repair, Setting, StockMovement, Store, Supplier, User } = await import('../db/models.js')

const STORE_A = 'st_sale_a'
const STORE_B = 'st_sale_b'
const PASSWORD = 'SaleStock1'

let server
let baseUrl

async function cleanup() {
  const filter = { storeId: { $in: [STORE_A, STORE_B] } }
  await Promise.all([
    User.deleteMany({ $or: [filter, { username: { $in: ['OwnerSaleA', 'StaffSaleA', 'OwnerSaleB'] } }] }),
    Product.deleteMany(filter),
    StockMovement.deleteMany(filter),
    Supplier.deleteMany(filter),
    Client.deleteMany(filter),
    Repair.deleteMany(filter),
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
  return { status: response.status, body: await response.json() }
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
  await createStore(STORE_A, 'OwnerSaleA')
  await createStore(STORE_B, 'OwnerSaleB')
  await User.create({
    _id: 'u_sale_staff',
    storeId: STORE_A,
    username: 'StaffSaleA',
    name: 'StaffSaleA',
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
  if (server) await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())))
  await disconnectDb()
})

test('une catégorie libre ignore les espaces et les majuscules', async () => {
  const owner = await login('OwnerSaleA')
  const first = await api(owner.body.token, '/api/products', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Coque noire',
      category: 'Coque',
      purchasePrice: 5,
      salePrice: 15,
      quantity: 2,
    }),
  })
  assert.equal(first.status, 201)
  assert.equal(first.body.category, 'Coque')

  const second = await api(owner.body.token, '/api/products', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Coque rouge',
      category: '  coque  ',
      purchasePrice: 5,
      salePrice: 16,
      quantity: 1,
    }),
  })
  assert.equal(second.status, 201)
  assert.equal(second.body.category, 'Coque')

  const categories = await api(owner.body.token, '/api/products/categories')
  assert.equal(categories.body.filter((name) => name.toLowerCase() === 'coque').length, 1)
  assert.equal(categories.body.includes('smartphone'), true)
})

test('un employé choisit ou ajoute un fournisseur sans gérer les fournisseurs', async () => {
  const staff = await login('StaffSaleA')
  const owner = await login('OwnerSaleA')
  const other = await login('OwnerSaleB')

  const blocked = await api(staff.body.token, '/api/suppliers')
  assert.equal(blocked.status, 403)

  const created = await api(staff.body.token, '/api/products/suppliers', {
    method: 'POST',
    body: JSON.stringify({ name: '  Grossiste Tunis ', phone: '20111222' }),
  })
  assert.equal(created.status, 201)

  const again = await api(staff.body.token, '/api/products/suppliers', {
    method: 'POST',
    body: JSON.stringify({ name: 'grossiste tunis' }),
  })
  assert.equal(again.status, 200)
  assert.equal(again.body.id, created.body.id)

  const listed = await api(staff.body.token, '/api/products/suppliers')
  assert.equal(listed.status, 200)
  assert.equal(listed.body.some((row) => row.id === created.body.id), true)

  const hidden = await api(other.body.token, '/api/products/suppliers')
  assert.equal(hidden.body.some((row) => row.id === created.body.id), false)

  const product = await api(staff.body.token, '/api/products', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Chargeur test',
      category: 'Chargeur',
      salePrice: 20,
      quantity: 1,
      newSupplierName: 'Grossiste Tunis',
    }),
  })
  assert.equal(product.status, 201)
  assert.equal(product.body.supplierId, created.body.id)

  const ownerList = await api(owner.body.token, '/api/suppliers')
  assert.equal(ownerList.body.filter((row) => row.name.toLowerCase() === 'grossiste tunis').length, 1)
})

test('un code inconnu est signalé, le stock baisse après la vente, le propriétaire ajoute du stock', async () => {
  const owner = await login('OwnerSaleA')
  const staff = await login('StaffSaleA')

  const created = await api(owner.body.token, '/api/products', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Verre test',
      category: 'Verre',
      purchasePrice: 3,
      salePrice: 10,
      quantity: 2,
      barcode: '6191999000999',
    }),
  })
  assert.equal(created.status, 201)

  const unknown = await api(staff.body.token, '/api/products/lookup?code=000000')
  assert.equal(unknown.body.found, false)

  const found = await api(staff.body.token, '/api/products/lookup?code=6191999000999')
  assert.equal(found.body.found, true)

  const beforeSale = found.body.product.quantity
  const sale = await api(staff.body.token, '/api/sales', {
    method: 'POST',
    body: JSON.stringify({
      amountReceived: 10,
      items: [{ productId: created.body.id, qty: 1, price: 10 }],
    }),
  })
  assert.equal(sale.status, 201)
  const afterSale = await api(owner.body.token, `/api/products/${created.body.id}`)
  assert.equal(afterSale.body.quantity, beforeSale - 1)

  const staffAdd = await api(staff.body.token, '/api/stock/add', {
    method: 'POST',
    body: JSON.stringify({ productId: created.body.id, quantity: 1 }),
  })
  assert.equal(staffAdd.status, 403)

  const added = await api(owner.body.token, '/api/stock/add', {
    method: 'POST',
    body: JSON.stringify({ productId: created.body.id, quantity: 1 }),
  })
  assert.equal(added.status, 201)
  assert.equal(added.body.quantity, beforeSale)

  const history = await api(owner.body.token, `/api/products/${created.body.id}/history`)
  const movement = history.body.find((row) => row.reason === 'stock_add')
  assert.equal(Boolean(movement), true)
  assert.equal(movement.quantity, 1)
  assert.equal(movement.userName, 'OwnerSaleA')
  assert.equal(Boolean(movement.date), true)
})

test('un téléphone IMEI demande un IMEI par unité ajoutée', async () => {
  const owner = await login('OwnerSaleA')
  const created = await api(owner.body.token, '/api/products', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Téléphone IMEI',
      category: 'smartphone',
      purchasePrice: 400,
      salePrice: 700,
      quantity: 1,
      imei: '356938035643801',
    }),
  })
  assert.equal(created.status, 201)

  const missing = await api(owner.body.token, '/api/stock/add', {
    method: 'POST',
    body: JSON.stringify({ productId: created.body.id, quantity: 1 }),
  })
  assert.equal(missing.status, 400)
  assert.equal(missing.body.code, 'IMEI_REQUIRED')

  const added = await api(owner.body.token, '/api/stock/add', {
    method: 'POST',
    body: JSON.stringify({ productId: created.body.id, quantity: 1, imeis: ['356938035643802'] }),
  })
  assert.equal(added.status, 201)
  assert.equal(added.body.quantity, 2)
  assert.equal(added.body.imeis.includes('356938035643802'), true)

  const lookup = await api(owner.body.token, '/api/products/lookup?code=356938035643802')
  assert.equal(lookup.body.found, true)
  assert.equal(lookup.body.matchedImei, '356938035643802')
})

test('une réparation crée ou retrouve le client par son numéro dans la même boutique', async () => {
  const staff = (await login('StaffSaleA')).body.token
  const other = (await login('OwnerSaleB')).body.token
  const send = (token, method, path, body) => api(token, path, { method, body: JSON.stringify(body) })
  const repair = { clientName: 'Sami', clientPhone: '22 123 456', device: 'Galaxy A15', issue: 'Écran' }

  const foreign = await send(other, 'POST', '/api/clients', { name: 'Autre boutique', phone: '22123456' })
  assert.equal(foreign.status, 201)

  const invalid = await send(staff, 'POST', '/api/repairs', { ...repair, clientPhone: '123' })
  assert.equal(invalid.status, 400)
  assert.equal(await Client.countDocuments({ storeId: STORE_A }), 0)

  const first = await send(staff, 'POST', '/api/repairs', repair)
  assert.equal(first.status, 201)
  assert.ok(first.body.clientId)
  assert.notEqual(first.body.clientId, foreign.body.id)
  assert.equal(first.body.clientPhone, '22 123 456')

  const second = await send(staff, 'POST', '/api/repairs', { ...repair, clientPhone: '+216 22123456' })
  assert.equal(second.status, 201)
  assert.equal(second.body.clientId, first.body.clientId)
  assert.equal(await Client.countDocuments({ storeId: STORE_A }), 1)

  const moved = await send(staff, 'PUT', `/api/repairs/${second.body.id}`, { clientName: 'Lina', clientPhone: '98111222' })
  assert.equal(moved.status, 200)
  assert.notEqual(moved.body.clientId, first.body.clientId)
  assert.equal(moved.body.clientName, 'Lina')

  const list = await api(staff, '/api/repairs')
  assert.equal(list.body.find((row) => row.id === second.body.id).clientPhone, '98111222')

  const legacy = await send(staff, 'POST', '/api/clients', { name: 'Ancien client' })
  const old = await send(staff, 'POST', '/api/repairs', { clientId: legacy.body.id, device: 'Nokia', issue: 'Batterie' })
  assert.equal(old.body.clientPhone, '')
  const completed = await send(staff, 'PUT', `/api/repairs/${old.body.id}`, { clientName: 'Ancien client', clientPhone: '55000111' })
  assert.equal(completed.body.clientId, legacy.body.id)
  assert.equal(completed.body.clientPhone, '55000111')
})
