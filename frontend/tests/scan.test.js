import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createBurst, normalizeScan } from '../src/utils/scanCode.js'

const type = (burst, text, gap, start = 1000) => {
  let time = start
  for (const key of text) burst.push(key, (time += gap))
  return time
}

test('les chiffres d’un clavier AZERTY ou arabe redeviennent des chiffres', () => {
  assert.equal(normalizeScan('&é"\'(-è_çà'), '1234567890')
  assert.equal(normalizeScan('٦١٩١٢٣٤٥'), '61912345')
  assert.equal(normalizeScan(' 6191234567890 '), '6191234567890')
  assert.equal(normalizeScan('CHG-USB-C'), 'CHG-USB-C')
})

test('une rafale terminée par Entrée ou Tab est un scan, une saisie à la main non', () => {
  for (const end of ['Enter', 'Tab']) {
    const burst = createBurst()
    const time = type(burst, '6191234567890', 8)
    assert.equal(burst.push(end, time + 8), '6191234567890')
  }
  const hand = createBurst()
  const time = type(hand, 'chargeur', 130)
  assert.equal(hand.push('Enter', time + 130), '')
})

test('un lecteur sans touche de fin est aussi reconnu', () => {
  const burst = createBurst()
  type(burst, '6191234567890', 8)
  assert.equal(burst.flush(), '6191234567890')
  assert.equal(burst.flush(), '')
})
