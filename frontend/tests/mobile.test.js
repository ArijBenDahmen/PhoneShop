import { test } from 'node:test'
import assert from 'node:assert/strict'
import { stockEntry } from '../src/features/products/stockEntry.js'
import { indexProducts, searchShelf } from '../src/features/pos/catalogSearch.js'
import { formatDate, formatCurrency, getLocale } from '../src/utils/format.js'
import { mainNavItems, visibleMoreItems } from '../src/layouts/navItems.js'
import { stockStatus } from '../src/utils/calculations.js'

test('le statut passe de normal à faible à 5 unités et à rupture à zéro', () => {
  assert.equal(stockStatus({ quantity: 6 }), 'ok')
  assert.equal(stockStatus({ quantity: 5, minQuantity: 0 }), 'low')
  assert.equal(stockStatus({ quantity: 1 }), 'low')
  assert.equal(stockStatus({ quantity: 0 }), 'out')
  assert.equal(stockStatus({ quantity: 7, minQuantity: 8 }), 'low')
})

test('ni Clients, ni Dépenses, ni Ventes dans le menu principal ou dans Plus', () => {
  for (const role of ['owner', 'admin', 'staff']) {
    const items = [...mainNavItems, ...visibleMoreItems({ role })]
    assert.ok(!items.some(({ to }) => to === '/clients'))
    assert.ok(!items.some(({ to }) => to === '/expenses'))
    assert.ok(!items.some(({ to }) => to === '/sales'))
    assert.ok(items.some(({ to }) => to === '/repairs'))
    assert.ok(items.some(({ to }) => to === '/pos'))
  }
})

test('la caisse regroupe les téléphones dans un seul filtre sans modifier les produits', () => {
  const phones = ['smartphone', 'Télephon e', 'Téléphone', 'هاتف'].map((category) => ({ category }))
  const index = indexProducts([...phones, { category: 'Coques téléphone' }])
  assert.deepEqual([...new Set(index.map((item) => item.category))], ['smartphone', 'Coques téléphone'])
  assert.deepEqual(searchShelf(index, '', 'smartphone'), phones)
  assert.equal(phones[1].category, 'Télephon e')
})

test('la caisse recherche dans tout le catalogue avant de limiter les résultats', () => {
  const products = Array.from({ length: 50 }, (_, i) => ({
    name: `Article ${i}`, category: i % 2 ? 'Coques' : 'Divers', barcode: `CODE-${i}`,
  }))
  products[49].imeis = ['356938035643801', '356938035643802']
  const index = indexProducts(products)
  assert.equal(searchShelf(index, '', '').length, 24)
  assert.deepEqual(searchShelf(index, ' code-49 ', 'Coques'), [products[49]])
  assert.deepEqual(searchShelf(index, '356938035643802', ''), [products[49]])
  assert.deepEqual(searchShelf(index, 'article 49', 'Divers'), [])
})

test('une grande quantité collée ne crée pas des milliers de champs', () => {
  assert.equal(stockEntry('99999999', true, []).visible, 5)
  assert.equal(stockEntry('99999999', true, []).ready, false)
  assert.deepEqual(stockEntry('99999999', false, []), { valid: true, ready: true, visible: 0 })
  for (const qty of ['', '0', '-3', '2.5', '1e99']) {
    assert.equal(stockEntry(qty, false, []).ready, false)
  }
})

test('un IMEI par unité, même si la saisie est faite dans le désordre', () => {
  const entries = []
  entries[1] = ' 222 '
  assert.equal(stockEntry(2, true, entries).ready, false)
  entries[0] = '111'
  assert.equal(stockEntry(2, true, entries).ready, true)
  assert.deepEqual(stockEntry(2, true, entries).imeis, ['111', '222'])
  assert.deepEqual(stockEntry(1, true, entries).imeis, ['111'])
  assert.equal(stockEntry(3, true, entries).ready, false)
})

test('la mise en cache respecte les formats tunisien français et arabe', () => {
  const date = new Date(2026, 8, 15)
  for (const lang of ['fr', 'ar', 'fr']) {
    const locale = getLocale(lang)
    assert.equal(formatCurrency(15.125, lang), new Intl.NumberFormat(locale, { style: 'currency', currency: 'TND' }).format(15.125))
    assert.equal(formatDate(date, lang), new Intl.DateTimeFormat(locale, { day: '2-digit', month: 'short', year: 'numeric' }).format(date))
  }
})
