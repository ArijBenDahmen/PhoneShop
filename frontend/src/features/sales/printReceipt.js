export function printReceipt(mode) {
  document.body.dataset.print = mode
  const style = document.createElement('style')
  style.id = 'print-page-size'
  style.textContent =
    mode === 'ticket' ? '@page { size: 80mm auto; margin: 4mm; }' : '@page { size: A4; margin: 12mm; }'
  document.head.appendChild(style)
  window.print()
  window.setTimeout(() => {
    style.remove()
    delete document.body.dataset.print
  }, 300)
}
