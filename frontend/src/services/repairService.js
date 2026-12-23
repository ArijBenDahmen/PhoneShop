import { api } from './api'

export async function getRepairs() {
  const { data } = await api.get('/repairs')
  return data
}

export async function getRecentRepairs(limit = 6) {
  const { data } = await api.get('/repairs/recent', { params: { limit } })
  return data
}

export async function getReadyRepairs() {
  const { data } = await api.get('/repairs/ready')
  return data
}

export async function createRepair(payload) {
  const { data } = await api.post('/repairs', payload)
  return data
}

export async function updateRepair(id, payload) {
  const { data } = await api.put(`/repairs/${id}`, payload)
  return data
}

export async function updateRepairStatus(id, status) {
  const { data } = await api.patch(`/repairs/${id}/status`, { status })
  return data
}
