import jwt from 'jsonwebtoken'
import { config } from '../config.js'
import { getUserById } from '../db/queries.js'
import { mapUser } from '../db/mappers.js'
import { unauthorized } from '../utils/http.js'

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
      req.user = mapUser(user)
      next()
    } catch (err) {
      next(err)
    }
  })
}
