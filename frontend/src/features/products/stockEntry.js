// Only mount a few empty fields ahead of the last entered IMEI, even after a large paste.
export function stockEntry(quantity, tracked, entries) {
  const count = Number(quantity)
  const valid = Number.isSafeInteger(count) && count > 0
  if (!valid || !tracked) return { valid, ready: valid, visible: 0 }

  const visible = Math.min(count, entries.length + 5)
  const imeis = Array.from(entries.slice(0, count), (value) => value?.trim() || '')
  const ready = imeis.length === count && imeis.every(Boolean)
  return { valid, ready, visible, imeis }
}
