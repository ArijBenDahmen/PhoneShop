import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { User } from '../db/models.js'
import { getStoreById } from '../db/queries.js'
import { mapUser } from '../db/mappers.js'
import { requireOwner } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { asyncHandler, badRequest, forbidden, notFound } from '../utils/http.js'
import { currentStoreId, tenantFilter } from '../tenant.js'

const router = Router()

async function getStoreStaff(id) {
  const user = await User.findOne(tenantFilter({ _id: id })).lean()
  if (!user) throw notFound('Utilisateur introuvable')
  if (user.role !== 'staff') {
    throw forbidden('Seul un employé de la boutique peut être modifié.', 'STAFF_ONLY')
  }
  return user
}

router.get(
  '/',
  requireOwner,
  asyncHandler(async (_req, res) => {
    const store = await getStoreById(currentStoreId())
    const rows = await User.find(tenantFilter()).sort({ name: 1 }).lean()
    res.json(rows.map((row) => mapUser(row, store)))
  }),
)

router.post(
  '/',
  asyncHandler(async () => {
    throw forbidden('Seul le super administrateur peut ajouter un utilisateur.', 'SUPERADMIN_REQUIRED')
  }),
)

router.patch(
  '/:id/active',
  requireOwner,
  validate(z.object({ active: z.boolean() })),
  asyncHandler(async (req, res) => {
    const current = await getStoreStaff(req.params.id)
    const updated = await User.findOneAndUpdate(
      tenantFilter({ _id: current._id }),
      { active: req.body.active },
      { new: true },
    ).lean()
    const store = await getStoreById(currentStoreId())
    res.json(mapUser(updated, store))
  }),
)

router.patch(
  '/:id/password',
  requireOwner,
  validate(z.object({ password: z.string().min(8) })),
  asyncHandler(async (req, res) => {
    const current = await getStoreStaff(req.params.id)
    if (req.body.password.length < 8) {
      throw badRequest('Le mot de passe doit contenir au moins 8 caractères.', 'PASSWORD_TOO_SHORT')
    }
    await User.findOneAndUpdate(tenantFilter({ _id: current._id }), {
      passwordHash: await bcrypt.hash(req.body.password, 10),
      mustChangePassword: true,
    })
    const store = await getStoreById(currentStoreId())
    const updated = await User.findOne(tenantFilter({ _id: current._id })).lean()
    res.json(mapUser(updated, store))
  }),
)

export default router
