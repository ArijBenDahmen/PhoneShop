import { api } from './api'

export async function searchAll(rawQuery) {
  const query = String(rawQuery || '').trim()
  if (query.length < 2) return []
  const { data } = await api.get('/search', { params: { q: query } })
  return data
}
