import { api } from './api'

export async function getSuperAdminStats() {
  const { data } = await api.get('/superadmin/stats')
  return data
}

export async function getSuperAdminStores(q = '') {
  const { data } = await api.get('/superadmin/stores', { params: { q } })
  return data
}

export async function createSuperAdminStore(payload) {
  const { data } = await api.post('/superadmin/stores', payload)
  return data
}

export async function updateSuperAdminStore(id, payload) {
  const { data } = await api.put(`/superadmin/stores/${id}`, payload)
  return data
}

export async function suspendSuperAdminStore(id) {
  const { data } = await api.patch(`/superadmin/stores/${id}/suspend`)
  return data
}

export async function reactivateSuperAdminStore(id) {
  const { data } = await api.patch(`/superadmin/stores/${id}/reactivate`)
  return data
}

export async function resetSuperAdminStorePassword(id, temporaryPassword) {
  const { data } = await api.post(`/superadmin/stores/${id}/reset-password`, { temporaryPassword })
  return data
}

export async function getSuperAdminStoreUsers(id) {
  const { data } = await api.get(`/superadmin/stores/${id}/users`)
  return data
}

export async function createSuperAdminStoreUser(id, payload) {
  const { data } = await api.post(`/superadmin/stores/${id}/users`, payload)
  return data
}

export async function extendSuperAdminStore(id, subscriptionEndsAt) {
  const { data } = await api.patch(`/superadmin/stores/${id}/subscription`, { subscriptionEndsAt })
  return data
}

export async function exportSuperAdminStore(id) {
  const { data } = await api.get(`/superadmin/stores/${id}/export`)
  return data
}

export async function deleteSuperAdminStore(id, confirmName) {
  const { data } = await api.delete(`/superadmin/stores/${id}`, { data: { confirmName } })
  return data
}
