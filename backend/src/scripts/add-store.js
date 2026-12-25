import bcrypt from 'bcryptjs'
import '../config.js'
import { connectDb, disconnectDb } from '../db/connection.js'
import { Setting, Store, User } from '../db/models.js'
import { createId } from '../utils/ids.js'
import { addYearsIso } from '../utils/subscription.js'

const storeName = String(process.env.STORE_NAME || '').trim()
const city = String(process.env.STORE_CITY || '').trim()
const phone = String(process.env.STORE_PHONE || '').trim()
const adminName = String(process.env.STORE_ADMIN_NAME || '').trim()
const password = String(process.env.STORE_ADMIN_PASSWORD || '')

if (!storeName || !adminName) {
  console.error('STORE_NAME et STORE_ADMIN_NAME sont obligatoires.')
  process.exit(1)
}

if (!password) {
  console.error('STORE_ADMIN_PASSWORD est manquant dans les variables d’environnement.')
  process.exit(1)
}

if (password.length < 8) {
  console.error('STORE_ADMIN_PASSWORD doit contenir au moins 8 caractères.')
  process.exit(1)
}

await connectDb()

try {
  const existingUser = await User.findOne({ $or: [{ name: adminName }, { username: adminName }] }).lean()
  if (existingUser) {
    console.error('Ce nom d’administrateur est déjà utilisé.')
    process.exitCode = 1
  } else {
    const storeId = createId('st')
    await Store.create({
      _id: storeId,
      name: storeName,
      city,
      phone,
      status: 'active',
      subscriptionEndsAt: addYearsIso(1),
    })
    await Setting.create({
      _id: storeId,
      storeId,
      shopName: storeName,
      city,
      phone,
      currency: 'TND',
      language: 'fr',
    })
    await User.create({
      _id: createId('u'),
      storeId,
      username: adminName,
      name: adminName,
      passwordHash: await bcrypt.hash(password, 10),
      role: 'owner',
    })
    console.log(`Point de vente créé : ${storeName}`)
    console.log(`Administrateur créé : ${adminName}`)
  }
} finally {
  await disconnectDb()
}
