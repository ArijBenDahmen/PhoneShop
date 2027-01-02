import { api } from './api'

export async function getSalesReport({ period, key }) {
  const { data } = await api.get('/dashboard/sales-report', { params: { period, key } })
  return data
}
