import { randomUUID } from 'node:crypto'

export function createId(prefix) {
  return `${prefix}_${randomUUID().slice(0, 8)}`
}

export function nextReference(prefix, lastNumber) {
  const year = new Date().getFullYear()
  return `${prefix}-${year}-${String(Number(lastNumber) + 1).padStart(4, '0')}`
}

export function referenceNumber(reference, prefix, year = new Date().getFullYear()) {
  const match = String(reference || '').match(new RegExp(`^${prefix}-${year}-(\\d+)$`))
  return match ? Number(match[1]) : 0
}
