import { runWithStore } from '../tenant.js'
import { unauthorized } from '../utils/http.js'

export function attachTenant(req, _res, next) {
  if (!req.user?.storeId) {
    next(unauthorized('Point de vente introuvable'))
    return
  }
  runWithStore(req.user.storeId, () => next())
}
