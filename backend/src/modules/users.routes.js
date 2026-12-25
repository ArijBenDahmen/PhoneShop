import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { User } from '../db/models.js'
import { getStoreById } from '../db/queries.js'
import { mapUser } from '../db/mappers.js'
import { validate } from '../middleware/validate.js'
import { asyncHandler, badRequest } from '../utils/http.js'
import { createId } from '../utils/ids.js'
import { currentStoreId, tenantFilter } from '../tenant.js'

const router = Router()

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const store = await getStoreById(currentStoreId())
    const rows = await User.find(tenantFilter()).sort({ name: 1 }).lean()
    res.json(rows.map((row) => mapUser(row, store)))
  }),
)

router.post(
  '/',
  validate(
    z.object({
      name: z.string().min(2),
      password: z.string().min(4),
    }),
  ),
  asyncHandler(async (req, res) => {
    if (req.user.role === 'superadmin') {
      throw badRequest('Le super administrateur ne peut pas créer un compte depuis cette route.', 'FORBIDDEN')
    }
    if (req.user.role !== 'owner' && req.user.role !== 'admin') {
      throw badRequest('Seul le responsable peut ajouter un utilisateur.', 'FORBIDDEN')
    }
    if (req.body.role === 'superadmin') {
      throw badRequest('Le rôle super administrateur ne peut pas être créé depuis le site.', 'FORBIDDEN')
    }
    const name = req.body.name.trim()
    const existing = await User.findOne({ $or: [{ name }, { username: name }] }).lean()
    if (existing) throw badRequest('Ce nom est déjà utilisé.', 'NAME_TAKEN')

    const user = await User.create({
      _id: createId('u'),
      storeId: currentStoreId(),
      username: name,
      name,
      passwordHash: await bcrypt.hash(req.body.password, 10),
      role: 'staff',
    })
    const store = await getStoreById(currentStoreId())
    res.status(201).json(mapUser(user.toObject(), store))
  }),
)

export default router
