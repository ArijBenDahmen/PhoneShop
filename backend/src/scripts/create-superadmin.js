import bcrypt from 'bcryptjs'
import '../config.js'
import { connectDb, disconnectDb } from '../db/connection.js'
import { User } from '../db/models.js'
import { createId } from '../utils/ids.js'

const name = String(process.env.SUPERADMIN_NAME || '').trim()
const password = String(process.env.SUPERADMIN_PASSWORD || '')

if (!name) {
  console.error('SUPERADMIN_NAME est obligatoire.')
  process.exit(1)
}

if (!password) {
  console.error('SUPERADMIN_PASSWORD est manquant dans les variables d’environnement.')
  process.exit(1)
}

if (password.length < 8) {
  console.error('SUPERADMIN_PASSWORD doit contenir au moins 8 caractères.')
  process.exit(1)
}

await connectDb()

try {
  const existingSuperAdmin = await User.findOne({ role: 'superadmin' }).lean()
  if (existingSuperAdmin) {
    console.error('Un super administrateur existe déjà.')
    process.exitCode = 1
  } else {
    const existingName = await User.findOne({ $or: [{ name }, { username: name }] }).lean()
    if (existingName) {
      console.error('Ce nom d’utilisateur est déjà utilisé.')
      process.exitCode = 1
    } else {
      await User.create({
        _id: createId('u'),
        username: name,
        name,
        passwordHash: await bcrypt.hash(password, 10),
        role: 'superadmin',
        mustChangePassword: false,
      })
      console.log(`Super administrateur créé : ${name}`)
    }
  }
} finally {
  await disconnectDb()
}
