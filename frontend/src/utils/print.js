import { flushSync } from 'react-dom'

// ticket : le papier est celui de l'imprimante (rouleau de 80 mm), CSS n'accepte pas de hauteur automatique
const pages = {
  ticket: '@page { margin: 4mm; }',
  a4: '@page { size: A4; margin: 12mm; }',
}

// prepare : met à jour la feuille avant l'impression. title : nom proposé pour le fichier PDF.
export function printSheet(mode, { prepare, title } = {}) {
  if (prepare) flushSync(prepare)
  const style = document.createElement('style')
  style.textContent = pages[mode]
  document.head.appendChild(style)
  document.body.dataset.print = mode
  const previousTitle = document.title
  if (title) document.title = title
  // sur téléphone, window.print() rend la main avant la fin de l'impression
  window.addEventListener('afterprint', () => {
    style.remove()
    delete document.body.dataset.print
    document.title = previousTitle
  }, { once: true })
  window.print()
}
