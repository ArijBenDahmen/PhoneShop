const localeMap = {
  fr: 'fr-TN',
  ar: 'ar-TN',
}

export function getLocale(language) {
  return localeMap[language] || localeMap.fr
}

export function formatCurrency(amount, language = 'fr') {
  const value = Number(amount) || 0
  return new Intl.NumberFormat(getLocale(language), {
    style: 'currency',
    currency: 'TND',
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  }).format(value)
}

export function formatNumber(value, language = 'fr') {
  return new Intl.NumberFormat(getLocale(language)).format(Number(value) || 0)
}

export function formatDate(date, language = 'fr', options) {
  if (!date) return ''
  return new Intl.DateTimeFormat(getLocale(language), {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...options,
  }).format(new Date(date))
}

export function formatDateTime(date, language = 'fr') {
  if (!date) return ''
  return new Intl.DateTimeFormat(getLocale(language), {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date))
}

export function toInputDate(date) {
  const d = date instanceof Date ? date : new Date(date)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function startOfDay(date) {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  return d
}

export function endOfDay(date) {
  const d = new Date(date)
  d.setHours(23, 59, 59, 999)
  return d
}

export function addDays(date, days) {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d
}

export function isSameDay(a, b) {
  const da = new Date(a)
  const db = new Date(b)
  return (
    da.getFullYear() === db.getFullYear() &&
    da.getMonth() === db.getMonth() &&
    da.getDate() === db.getDate()
  )
}

export function isSameMonth(a, b) {
  const da = new Date(a)
  const db = new Date(b)
  return da.getFullYear() === db.getFullYear() && da.getMonth() === db.getMonth()
}
