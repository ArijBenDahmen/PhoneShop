import { api } from './api'

export async function getStockItems() {
  const { data } = await api.get('/stock')
  return data
}

export async function getStockAlerts() {
  const { data } = await api.get('/stock/alerts')
  return data
}

export async function adjustStock(payload) {
  const { data } = await api.post('/stock/adjustments', payload)
  return data
}
