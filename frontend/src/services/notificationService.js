import { api } from './api'

export async function getNotifications() {
  const { data } = await api.get('/notifications')
  return data
}

export async function markAllNotificationsRead() {
  const { data } = await api.patch('/notifications/read-all')
  return data
}
