import { api } from './api'

export async function getDashboardStats() {
  const { data } = await api.get('/dashboard/stats')
  return data
}

export async function getSalesReport({ period, key }) {
  const { data } = await api.get('/dashboard/sales-report', { params: { period, key } })
  return data
}

export async function getSalesChart({ period = 'day', from, to }) {
  const { data } = await api.get('/dashboard/sales-chart', {
    params: { period, from, to },
  })
  return data
}

export async function getDashboardAlerts() {
  const { data } = await api.get('/dashboard/alerts')
  return data
}
