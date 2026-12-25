import { api } from './api'

const SESSION_KEY = 'phoneshop.session'

export async function login(name, password) {
  const { data } = await api.post('/auth/login', { name, password })
  localStorage.setItem(SESSION_KEY, JSON.stringify(data))
  localStorage.setItem('phoneshop.token', data.token)
  return data
}

export async function changePassword(currentPassword, newPassword) {
  const { data } = await api.post('/auth/change-password', { currentPassword, newPassword })
  const session = getSession()
  if (session) {
    const next = { ...session, user: data.user }
    localStorage.setItem(SESSION_KEY, JSON.stringify(next))
  }
  return data
}

export function getSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function logout() {
  localStorage.removeItem(SESSION_KEY)
  localStorage.removeItem('phoneshop.token')
}
