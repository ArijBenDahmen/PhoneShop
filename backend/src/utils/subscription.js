export function todayIsoDate(date = new Date()) {
  return date.toISOString().slice(0, 10)
}

export function addYearsIso(years = 1, from = new Date()) {
  const next = new Date(from)
  next.setFullYear(next.getFullYear() + years)
  return todayIsoDate(next)
}

export function isSubscriptionExpired(store, now = new Date()) {
  if (!store?.subscriptionEndsAt) return false
  const end = new Date(`${store.subscriptionEndsAt}T23:59:59.999`)
  return end.getTime() < now.getTime()
}

export function isStoreBlocked(store) {
  if (!store) return { blocked: true, code: 'STORE_MISSING', message: 'Point de vente introuvable.' }
  if (store.status === 'suspended') {
    return {
      blocked: true,
      code: 'STORE_SUSPENDED',
      message: 'Cette boutique est suspendue. Les données sont conservées. Contactez le super administrateur.',
    }
  }
  if (isSubscriptionExpired(store)) {
    return {
      blocked: true,
      code: 'STORE_EXPIRED',
      message: 'L’abonnement de cette boutique a expiré. Les données sont conservées. Contactez le super administrateur.',
    }
  }
  return { blocked: false }
}
