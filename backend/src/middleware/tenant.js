import { runWithStore } from '../tenant.js'
import { unauthorized } from '../utils/http.js'

export function attachTenant(req, _res, next) {
  if (!req.user?.storeId) {
    next(unauthorized('Point de vente introuvable'))
    return
  }
  if (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) {
    delete req.body.storeId
    delete req.body.store
  }
  if (req.query && typeof req.query === 'object') {
    delete req.query.storeId
    delete req.query.store
  }
  runWithStore(req.user.storeId, () => next())
}
