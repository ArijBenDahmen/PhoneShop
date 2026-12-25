export class HttpError extends Error {
  constructor(status, message, code) {
    super(message)
    this.status = status
    this.code = code || 'HTTP_ERROR'
  }
}

export function notFound(message = 'Ressource introuvable') {
  return new HttpError(404, message, 'NOT_FOUND')
}

export function badRequest(message = 'Requête invalide', code = 'BAD_REQUEST') {
  return new HttpError(400, message, code)
}

export function unauthorized(message = 'Non authentifié') {
  return new HttpError(401, message, 'UNAUTHORIZED')
}

export function forbidden(message = 'Accès refusé', code = 'FORBIDDEN') {
  return new HttpError(403, message, code)
}

export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next)
  }
}
