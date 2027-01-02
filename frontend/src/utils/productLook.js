// devine la forme et la couleur d'un produit à partir de ses champs, pour le dessiner
const kinds = [
  ['glass', /verre|tremp|protect|film|glass|حماية|زجاج/],
  ['case', /coque|[ée]tui|housse|case|cover|غطاء|كوفر/],
  ['audio', /[ée]couteur|casque|airpod|buds|kit main|enceinte|baffle|audio|سماعة/],
  ['cable', /c[âa]ble|cable|كابل/],
  ['charger', /charg|adaptateur|شاحن/],
  ['battery', /power ?bank|batterie|بطارية/],
  ['watch', /watch|montre|bracelet|ساعة/],
  ['tablet', /tablette|tablet|ipad|\btab\b|لوحة/],
]
const phone = /smart ?phone|t[ée]l[ée]phone?|mobile|iphone|galaxy|redmi|هاتف/

const colors = [
  [/noir|black|أسود|اسود/, '#26323d'],
  [/blanc|white|أبيض|ابيض/, '#f6f2ea'],
  [/gris|gray|grey|silver|argent|graphite|titane|رمادي|فضي/, '#93a0aa'],
  [/bleu|\bblue\b|أزرق|ازرق/, '#1f6fa8'],
  [/vert|green|menthe|أخضر|اخضر/, '#3f9f86'],
  [/violet|purple|mauve|lavande|بنفسجي/, '#8272dc'],
  [/rose|pink|وردي/, '#ee7fac'],
  [/rouge|\bred\b|أحمر|احمر/, '#cf2f55'],
  [/dor[ée]|gold|\bor\b|jaune|beige|ذهبي|أصفر/, '#e3b866'],
]

export function productKind(product = {}) {
  const category = String(product.category || '').toLowerCase()
  const name = String(product.name || '').toLowerCase()
  if (category === 'smartphone') return 'phone'
  const text = `${category} ${name}`
  const found = kinds.find(([, pattern]) => pattern.test(text))
  if (found) return found[0]
  return phone.test(text) ? 'phone' : 'box'
}

export function productColor(product = {}) {
  const text = `${product.color || ''} ${product.name || ''}`.toLowerCase()
  return colors.find(([pattern]) => pattern.test(text))?.[1]
}
