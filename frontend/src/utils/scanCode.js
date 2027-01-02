// Un lecteur de code-barres USB ou Bluetooth se comporte comme un clavier très rapide.
// Sur un clavier français (AZERTY), les chiffres arrivent sous la forme « &é"'(-è_çà ».
const AZERTY = { '&': '1', 'é': '2', '"': '3', "'": '4', '(': '5', '-': '6', 'è': '7', '_': '8', 'ç': '9', 'à': '0' }
const ARABIC = '٠١٢٣٤٥٦٧٨٩'

export function normalizeScan(value) {
  const code = String(value || '').trim().replace(/[٠-٩]/g, (digit) => ARABIC.indexOf(digit))
  return code.length >= 6 && [...code].every((char) => AZERTY[char])
    ? [...code].map((char) => AZERTY[char]).join('')
    : code
}

const MAX_GAP = 70
const MIN_LENGTH = 6

// Repère une rafale de touches. push() renvoie le code quand la rafale se termine par Entrée ou Tab.
export function createBurst() {
  let text = ''
  let last = 0
  return {
    get text() { return text },
    push(key, time) {
      const fast = time - last <= MAX_GAP
      last = time
      if (key === 'Enter' || key === 'Tab') {
        const code = fast && text.length >= MIN_LENGTH ? normalizeScan(text) : ''
        text = ''
        return code
      }
      if (key.length === 1) text = fast ? text + key : key
      return ''
    },
    // certains lecteurs n'envoient ni Entrée ni Tab
    flush() {
      const code = text.length >= MIN_LENGTH + 2 ? normalizeScan(text) : ''
      text = ''
      return code
    },
  }
}
