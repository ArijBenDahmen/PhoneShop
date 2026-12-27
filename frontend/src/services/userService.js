import { api } from './api'

export async function getUsers() {
  const { data } = await api.get('/users')
  return data
}

export async function setUserActive(id, active) {
  const { data } = await api.patch(`/users/${id}/active`, { active })
  return data
}

export async function setUserPassword(id, password) {
  const { data } = await api.patch(`/users/${id}/password`, { password })
  return data
}
