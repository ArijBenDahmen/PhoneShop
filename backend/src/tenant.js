import { AsyncLocalStorage } from 'node:async_hooks'
import { unauthorized } from './utils/http.js'

const storage = new AsyncLocalStorage()

export function runWithStore(storeId, fn) {
  return storage.run({ storeId }, fn)
}

export function currentStoreId() {
  return storage.getStore()?.storeId || null
}

export function requireStoreId() {
  const storeId = currentStoreId()
  if (!storeId) {
    throw unauthorized('Point de vente introuvable')
  }
  return storeId
}

export function tenantFilter(extra = {}) {
  const storeId = requireStoreId()
  const { storeId: _ignored, ...rest } = extra
  return { ...rest, storeId }
}

export function withStore(doc = {}) {
  const storeId = requireStoreId()
  const { storeId: _ignored, ...rest } = doc
  return { ...rest, storeId }
}
