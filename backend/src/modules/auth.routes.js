import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { z } from 'zod'
import { config } from '../config.js'
import { getUserByUsername } from '../db/queries.js'
import { mapUser } from '../db/mappers.js'
import { requireAuth } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { asyncHandler, unauthorized } from '../utils/http.js'

const router = Router()

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
})

router.post(
  '/login',
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const user = await getUserByUsername(req.body.username)
    const valid = user ? await bcrypt.compare(req.body.password, user.passwordHash) : false
    if (!user || !valid) {
      throw unauthorized('Identifiant ou mot de passe incorrect.')
    }

    const token = jwt.sign({ sub: user._id, role: user.role }, config.jwtSecret, {
      expiresIn: config.jwtExpiresIn,
    })

    res.json({ token, user: mapUser(user) })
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
