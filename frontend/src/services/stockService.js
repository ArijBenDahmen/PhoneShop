import { api } from './api'

export async function getStockItems() {
  const { data } = await api.get('/stock')
  return data
}

export async function getStockAlerts() {
  const { data } = await api.get('/stock/alerts')
  return data
}

export async function getStockMovements(params = {}) {
  const { data } = await api.get('/stock/movements', { params })
  return data
}

export async function createStockMovement(payload) {
  const { data } = await api.post('/stock/movements', payload)
  return data
}

export async function addProductStock(payload) {
  const { data } = await api.post('/stock/add', payload)
  return data
}

export async function adjustStock(payload) {
  const { data } = await api.post('/stock/adjustments', payload)
  return data
}
