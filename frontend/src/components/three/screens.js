// dessins affichés sur l'écran du téléphone 3D
const FONT = '"Readex Pro Variable", "Readex Pro", system-ui, sans-serif'

function fitText(ctx, text, max, size, weight) {
  let current = size
  do {
    ctx.font = `${weight} ${current}px ${FONT}`
    current -= 2
  } while (ctx.measureText(text).width > max && current > 18)
}

function wallpaper(ctx, w, h) {
  const sky = ctx.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, '#0a639f')
  sky.addColorStop(1, '#003153')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)
}

function island(ctx, w) {
  ctx.fillStyle = '#07131d'
  ctx.beginPath()
  ctx.roundRect(w / 2 - 95, 34, 190, 52, 26)
  ctx.fill()
}

// écran d'accueil : porte bleue de Sidi Bou Saïd et fleurs terre cuite
export function drawWelcome(name) {
  return (ctx, w, h) => {
    wallpaper(ctx, w, h)
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.moveTo(95, h)
    ctx.lineTo(95, 800)
    ctx.arc(w / 2, 800, w / 2 - 95, Math.PI, 0)
    ctx.lineTo(w - 95, h)
    ctx.fill()
    ctx.fillStyle = '#00477a'
    ctx.beginPath()
    ctx.moveTo(150, h)
    ctx.lineTo(150, 810)
    ctx.arc(w / 2, 810, w / 2 - 150, Math.PI, 0)
    ctx.lineTo(w - 150, h)
    ctx.fill()
    ctx.fillStyle = '#003153'
    ctx.fillRect(w / 2 - 3, 625, 6, h)
    for (const side of [-1, 1]) {
      for (let row = 0; row < 7; row += 1) {
        for (let col = 0; col < 3; col += 1) {
          ctx.beginPath()
          ctx.arc(w / 2 + side * (42 + col * 46), 800 + row * 88, 9, 0, 7)
          ctx.fill()
        }
      }
    }
    const petals = [[560, 560, 44], [610, 620, 52], [540, 640, 34], [628, 715, 42], [575, 705, 30], [640, 520, 36], [505, 585, 24], [620, 800, 28], [585, 775, 20]]
    petals.forEach(([x, y, r], index) => {
      ctx.fillStyle = index % 3 === 0 ? '#dc8257' : '#c16333'
      ctx.beginPath()
      ctx.arc(x, y, r, 0, 7)
      ctx.fill()
    })
    island(ctx, w)
    ctx.fillStyle = '#ffffff'
    ctx.textAlign = 'center'
    fitText(ctx, name, w - 120, 96, 600)
    ctx.fillText(name, w / 2, 300)
  }
}

// ventes des sept derniers jours
export function drawSales({ title, value, days, rtl }) {
  return (ctx, w, h) => {
    wallpaper(ctx, w, h)
    island(ctx, w)
    ctx.direction = rtl ? 'rtl' : 'ltr'
    ctx.textAlign = 'start'
    const start = rtl ? w - 60 : 60
    ctx.fillStyle = 'rgba(255,255,255,.85)'
    fitText(ctx, title, w - 120, 46, 400)
    ctx.fillText(title, start, 230)
    ctx.fillStyle = '#ffffff'
    fitText(ctx, value, w - 120, 92, 600)
    ctx.fillText(value, start, 335)
    const best = Math.max(1, ...days.map((day) => day.total))
    const base = h - 190
    const step = (w - 110) / days.length
    ctx.textAlign = 'center'
    days.forEach((day, index) => {
      const slot = rtl ? days.length - 1 - index : index
      const x = 55 + slot * step
      const tall = Math.max(16, (day.total / best) * 720)
      const main = index === days.length - 1
      const width = step - 30
      ctx.fillStyle = main ? '#7a3210' : '#dccfbc'
      ctx.beginPath()
      ctx.moveTo(x + width, base - tall)
      ctx.lineTo(x + width + 16, base - tall - 16)
      ctx.lineTo(x + width + 16, base - 16)
      ctx.lineTo(x + width, base)
      ctx.fill()
      ctx.fillStyle = main ? '#e59a74' : '#ffffff'
      ctx.beginPath()
      ctx.moveTo(x, base - tall)
      ctx.lineTo(x + 16, base - tall - 16)
      ctx.lineTo(x + width + 16, base - tall - 16)
      ctx.lineTo(x + width, base - tall)
      ctx.fill()
      ctx.fillStyle = main ? '#c16333' : '#e7e3da'
      ctx.fillRect(x, base - tall, width, tall)
      ctx.fillStyle = '#ffffff'
      ctx.font = `500 32px ${FONT}`
      ctx.fillText(day.label, x + width / 2, base + 62)
    })
  }
}
