import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { z } from 'zod'
import { config } from '../config.js'
import { getStoreById, getUserByLogin } from '../db/queries.js'
import { mapUser } from '../db/mappers.js'
import { requireAuth } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { asyncHandler, unauthorized } from '../utils/http.js'

const router = Router()

const loginSchema = z.object({
  name: z.string().min(1).optional(),
  username: z.string().min(1).optional(),
  password: z.string().min(1),
})

function signUser(user) {
  return jwt.sign({ sub: user._id, role: user.role, storeId: user.storeId }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  })
}

router.post(
  '/login',
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const login = req.body.name || req.body.username
    const user = await getUserByLogin(login)
    const valid = user ? await bcrypt.compare(req.body.password, user.passwordHash) : false
    if (!user || !valid) {
      throw unauthorized('Identifiant ou mot de passe incorrect.')
    }

    const store = await getStoreById(user.storeId)
    res.json({ token: signUser(user), user: mapUser(user, store) })
  }),
)

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json(req.user)
  }),
)

router.post('/logout', requireAuth, (_req, res) => {
  res.json({ ok: true })
})

export default router
