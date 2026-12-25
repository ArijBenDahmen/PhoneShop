import bcrypt from 'bcryptjs'
import '../config.js'
import { connectDb, disconnectDb } from '../db/connection.js'
import { User } from '../db/models.js'

const username = String(process.env.ADMIN_USERNAME || 'admin').trim()
const password = String(process.env.ADMIN_PASSWORD || '')

if (!password) {
  console.error('ADMIN_PASSWORD est manquant dans les variables d’environnement.')
  process.exit(1)
}

if (password.length < 8) {
  console.error('ADMIN_PASSWORD doit contenir au moins 8 caractères.')
  process.exit(1)
}

await connectDb()

try {
  let user = await User.findOne({
    $or: [{ username }, { name: username }],
  })

  if (!user && username !== 'admin') {
    user = await User.findOne({ username: 'admin' })
  }

  if (!user) {
    const owners = await User.find({ role: { $in: ['owner', 'admin'] } }).sort({ createdAt: 1 })
    if (owners.length === 1) user = owners[0]
  }

  if (!user) {
    console.error('Aucun compte administrateur trouvé.')
    process.exitCode = 1
  } else {
    user.passwordHash = await bcrypt.hash(password, 10)
    await user.save()
    console.log('Mot de passe administrateur mis à jour.')
  }
} finally {
  await disconnectDb()
}
