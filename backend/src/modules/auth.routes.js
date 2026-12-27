import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { z } from 'zod'
import { rateLimit } from 'express-rate-limit'
import { config } from '../config.js'
import { Store, User } from '../db/models.js'
import { getStoreById, getUserByLogin } from '../db/queries.js'
import { mapUser } from '../db/mappers.js'
import { requireAuth } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { asyncHandler, badRequest, forbidden, unauthorized } from '../utils/http.js'
import { isStoreBlocked } from '../utils/subscription.js'

const router = Router()

const loginSchema = z.object({
  name: z.string().min(1).optional(),
  username: z.string().min(1).optional(),
  password: z.string().min(1),
})

// 10 essais ratés par nom de compte, puis blocage 15 minutes
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req) => String(req.body?.name || req.body?.username || '').trim().toLowerCase(),
  message: { message: 'Trop d’essais. Réessayez dans 15 minutes.', code: 'TOO_MANY_ATTEMPTS' },
})

function signUser(user) {
  return jwt.sign({ sub: user._id, role: user.role, storeId: user.storeId || null }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  })
}

router.post(
  '/login',
  loginLimiter,
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const login = req.body.name || req.body.username
    const user = await getUserByLogin(login)
    const valid = user ? await bcrypt.compare(req.body.password, user.passwordHash) : false
    if (!user || !valid) {
      throw unauthorized('Identifiant ou mot de passe incorrect.')
    }
    if (user.active === false) {
      throw forbidden('Ce compte est désactivé.', 'ACCOUNT_DISABLED')
    }

    const stamp = new Date().toISOString()
    let store = null
    if (user.role !== 'superadmin') {
      store = await getStoreById(user.storeId)
      const access = isStoreBlocked(store)
      if (access.blocked) throw forbidden(access.message, access.code)
      await Store.findByIdAndUpdate(user.storeId, { lastLoginAt: stamp })
    }

    await User.findByIdAndUpdate(user._id, { lastLoginAt: stamp })
    res.json({ token: signUser(user), user: mapUser({ ...user, lastLoginAt: stamp }, store) })
  }),
)

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json(req.user)
  }),
)

router.post(
  '/change-password',
  requireAuth,
  validate(
    z.object({
      currentPassword: z.string().min(1),
      newPassword: z.string().min(8),
    }),
  ),
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user.id)
    if (!user) throw unauthorized()
    const valid = await bcrypt.compare(req.body.currentPassword, user.passwordHash)
    if (!valid) throw badRequest('Mot de passe actuel incorrect.', 'BAD_PASSWORD')
    if (req.body.currentPassword === req.body.newPassword) {
      throw badRequest('Le nouveau mot de passe doit être différent.', 'PASSWORD_UNCHANGED')
    }
    user.passwordHash = await bcrypt.hash(req.body.newPassword, 10)
    user.mustChangePassword = false
    await user.save()
    const store = user.storeId ? await getStoreById(user.storeId) : null
    res.json({ user: mapUser(user.toObject(), store) })
  }),
)

router.post('/logout', requireAuth, (_req, res) => {
  res.json({ ok: true })
})

export default router
