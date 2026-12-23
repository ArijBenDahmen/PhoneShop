export function filterRows(rows, query, fields) {
  const value = String(query || '')
    .trim()
    .toLowerCase()
  if (!value) return rows || []
  return (rows || []).filter((row) =>
    fields.some((field) => String(row[field] || '').toLowerCase().includes(value)),
  )
}
