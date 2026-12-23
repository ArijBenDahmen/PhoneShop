import { api } from './api'

export async function getPurchases() {
  const { data } = await api.get('/purchases')
  return data
}

export async function createPurchase(payload) {
  const { data } = await api.post('/purchases', payload)
  return data
}

export async function updatePurchasePayment(id, paid) {
  const { data } = await api.patch(`/purchases/${id}/payment`, { paid })
  return data
}
