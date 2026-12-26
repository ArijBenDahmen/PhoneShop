import { Router } from 'express'
import { User } from '../db/models.js'
import { getStoreById } from '../db/queries.js'
import { mapUser } from '../db/mappers.js'
import { asyncHandler, forbidden } from '../utils/http.js'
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
  asyncHandler(async () => {
    throw forbidden('Seul le super administrateur peut ajouter un utilisateur.', 'SUPERADMIN_REQUIRED')
  }),
)

export default router
