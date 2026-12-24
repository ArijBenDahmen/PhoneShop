import { api } from './api'

export async function getSales() {
  const { data } = await api.get('/sales')
  return data
}

export async function getRecentSales(limit = 6) {
  const { data } = await api.get('/sales/recent', { params: { limit } })
  return data
}

export async function getSaleById(id) {
  const { data } = await api.get(`/sales/${id}`)
  return data
}

export async function createSale(payload) {
  const { data } = await api.post('/sales', payload)
  return data
}

export async function updateSalePayment(id, paid, extra = {}) {
  const { data } = await api.patch(`/sales/${id}/payment`, { paid, ...extra })
  return data
}

export async function cancelSale(id, reason) {
  const { data } = await api.patch(`/sales/${id}/cancel`, { reason })
  return data
}
