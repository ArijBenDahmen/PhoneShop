import { api } from './api'

export async function getReportSummary(month) {
  const { data } = await api.get('/reports/summary', { params: month ? { month } : {} })
  return data
}
