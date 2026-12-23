import { api } from './api'

export async function getInvoices() {
  const { data } = await api.get('/invoices')
  return data
}

export async function getDueInvoices(referenceDate = new Date()) {
  const { data } = await api.get('/invoices/due', {
    params: { date: referenceDate.toISOString() },
  })
  return data
}
