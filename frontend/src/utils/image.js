const MAX_PHOTO_BYTES = 20 * 1024

function dataUrlBytes(dataUrl) {
  const base64 = String(dataUrl).split(',')[1] || ''
  return Math.ceil((base64.length * 3) / 4)
}

export async function compressImageToLimit(file, maxBytes = MAX_PHOTO_BYTES) {
  const bitmap = await createImageBitmap(file)
  let width = bitmap.width
  let height = bitmap.height
  const maxSide = 640
  if (Math.max(width, height) > maxSide) {
    const scale = maxSide / Math.max(width, height)
    width = Math.max(1, Math.round(width * scale))
    height = Math.max(1, Math.round(height * scale))
  }

  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  let quality = 0.72
  let dataUrl = ''

  for (let attempt = 0; attempt < 14; attempt += 1) {
    canvas.width = width
    canvas.height = height
    context.drawImage(bitmap, 0, 0, width, height)
    dataUrl = canvas.toDataURL('image/jpeg', quality)
    if (dataUrlBytes(dataUrl) <= maxBytes) {
      bitmap.close?.()
      return dataUrl
    }
    if (quality > 0.4) quality -= 0.08
    else {
      width = Math.max(1, Math.round(width * 0.82))
      height = Math.max(1, Math.round(height * 0.82))
    }
  }

  bitmap.close?.()
  throw new Error('PHOTO_TOO_LARGE')
}
