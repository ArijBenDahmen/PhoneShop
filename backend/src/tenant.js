import { AsyncLocalStorage } from 'node:async_hooks'

const storage = new AsyncLocalStorage()

export function runWithStore(storeId, fn) {
  return storage.run({ storeId }, fn)
}

export function currentStoreId() {
  return storage.getStore()?.storeId || null
}

export function tenantFilter(extra = {}) {
  const storeId = currentStoreId()
  return storeId ? { storeId, ...extra } : extra
}

export function withStore(doc = {}) {
  const storeId = currentStoreId()
  return storeId ? { ...doc, storeId } : doc
}
