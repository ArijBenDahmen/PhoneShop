import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import bcrypt from 'bcryptjs'
import dotenv from 'dotenv'

dotenv.config()

function testUri(uri) {
  if (!uri) throw new Error('MONGODB_URI manquant')
  return uri.replace(/\/([^/?]+)(\?|$)/, '/phoneshop_login_test$2')
}

process.env.MONGODB_URI = testUri(process.env.MONGODB_URI)
process.env.JWT_SECRET = process.env.JWT_SECRET || 'login-limit-test-secret'

const { createApp } = await import('../app.js')
const { connectDb, disconnectDb } = await import('../db/connection.js')
const { Store, User } = await import('../db/models.js')

const STORE_ID = 'st_login_test'
const PASSWORD = 'LoginTest123'
const USERNAME = 'LoginLimitUser'

let server
let baseUrl

async function login(name, password) {
  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, password }),
  })
  const body = await response.json()
  return { status: response.status, body }
}

before(async () => {
  await connectDb()
  await User.deleteMany({ storeId: STORE_ID })
  await Store.deleteMany({ _id: STORE_ID })
  await Store.create({
    _id: STORE_ID,
    name: 'Boutique Login',
    status: 'active',
    subscriptionEndsAt: '2027-12-31',
  })
  await User.create({
    _id: 'u_login_limit',
    storeId: STORE_ID,
    username: USERNAME,
    name: USERNAME,
    passwordHash: await bcrypt.hash(PASSWORD, 10),
    role: 'owner',
  })

  const app = createApp()
  server = await new Promise((resolve) => {
    const listener = app.listen(0, () => resolve(listener))
  })
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

after(async () => {
  await User.deleteMany({ storeId: STORE_ID })
  await Store.deleteMany({ _id: STORE_ID })
  if (server) {
    await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())))
  }
  await disconnectDb()
})

test('après 10 échecs, la connexion est bloquée même avec le bon mot de passe', async () => {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const failed = await login(USERNAME, 'mauvais-mot-de-passe')
    assert.equal(failed.status, 401)
  }

  const blocked = await login(USERNAME, PASSWORD)
  assert.equal(blocked.status, 429)
  assert.equal(blocked.body.code, 'TOO_MANY_ATTEMPTS')
})
