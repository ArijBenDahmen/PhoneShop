import { badRequest } from './http.js'

const MAX_PHOTO_BYTES = 20 * 1024

export function assertProductPhoto(photo) {
  if (photo == null || photo === '') return ''
  const match = String(photo).match(/^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/)
  if (!match) throw badRequest('Photo invalide.', 'PHOTO_INVALID')
  const bytes = Buffer.from(match[2], 'base64').length
  if (bytes > MAX_PHOTO_BYTES) {
    throw badRequest('La photo doit faire 20 Ko maximum.', 'PHOTO_TOO_LARGE')
  }
  return String(photo)
}
