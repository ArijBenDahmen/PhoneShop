import { randomUUID } from 'node:crypto'

export function createId(prefix) {
  return `${prefix}_${randomUUID().slice(0, 8)}`
}

export function nextReference(prefix, count) {
  const year = new Date().getFullYear()
  return `${prefix}-${year}-${String(count + 1).padStart(4, '0')}`
}
