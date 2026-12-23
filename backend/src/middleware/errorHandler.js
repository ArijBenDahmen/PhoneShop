import { ZodError } from 'zod'

export function errorHandler(err, _req, res, _next) {
  if (err instanceof ZodError) {
    res.status(400).json({
      message: 'Données invalides',
      code: 'VALIDATION_ERROR',
      details: err.issues,
    })
    return
  }

  const status = err.status || 500
  res.status(status).json({
    message: err.message || 'Erreur serveur',
    code: err.code || 'SERVER_ERROR',
  })
}
