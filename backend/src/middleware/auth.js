import jwt from 'jsonwebtoken'
import { config } from '../config.js'
import { getStoreById, getUserById } from '../db/queries.js'
import { mapUser } from '../db/mappers.js'
import { forbidden, unauthorized } from '../utils/http.js'
import { isStoreBlocked } from '../utils/subscription.js'

const PASSWORD_CHANGE_PATHS = new Set(['/api/auth/me', '/api/auth/logout', '/api/auth/change-password'])

export function requireAuth(req, _res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null
  if (!token) {
    next(unauthorized())
    return
  }

  jwt.verify(token, config.jwtSecret, async (error, payload) => {
    if (error) {
      next(unauthorized('Session expirée ou invalide'))
      return
    }
    try {
      const user = await getUserById(payload.sub)
      if (!user) {
        next(unauthorized())
        return
      }
      if (user.active === false) {
        next(forbidden('Ce compte est désactivé.', 'ACCOUNT_DISABLED'))
        return
      }

      if (user.role !== 'superadmin') {
        const store = user.storeId ? await getStoreById(user.storeId) : null
        const access = isStoreBlocked(store)
        if (access.blocked) {
          next(forbidden(access.message, access.code))
          return
        }
        req.user = mapUser(user, store)
      } else {
        req.user = mapUser(user, null)
      }

      const path = String(req.originalUrl || '').split('?')[0]
      if (user.mustChangePassword && !PASSWORD_CHANGE_PATHS.has(path)) {
        next(forbidden('Vous devez changer votre mot de passe avant de continuer.', 'MUST_CHANGE_PASSWORD'))
        return
      }

      next()
    } catch (err) {
      next(err)
    }
  })
}

export function requireSuperAdmin(req, _res, next) {
  if (req.user?.role !== 'superadmin') {
    next(forbidden('Accès réservé au super administrateur.', 'SUPERADMIN_REQUIRED'))
    return
  }
  next()
}

export function requireOwner(req, _res, next) {
  if (req.user?.role !== 'owner' && req.user?.role !== 'admin') {
    next(forbidden('Accès réservé au propriétaire de la boutique.', 'OWNER_REQUIRED'))
    return
  }
  next()
}

export function rejectSuperAdmin(req, _res, next) {
  if (req.user?.role === 'superadmin') {
    next(forbidden('Le super administrateur ne consulte pas les ventes ni les clients des boutiques.', 'STORE_DATA_FORBIDDEN'))
    return
  }
  next()
}
