import { api } from './api'

export async function getRepairs() {
  const { data } = await api.get('/repairs')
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
