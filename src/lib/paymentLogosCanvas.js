function roundedRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + rad, y)
  ctx.arcTo(x + w, y, x + w, y + h, rad)
  ctx.arcTo(x + w, y + h, x, y + h, rad)
  ctx.arcTo(x, y + h, x, y, rad)
  ctx.arcTo(x, y, x + w, y, rad)
  ctx.closePath()
}

/**
 * Dibuja el logotipo vectorial SPEI en el canvas del PDF.
 */
export function drawSpeiLogoOnCanvas(ctx, x, y, w = 86, h = 28) {
  ctx.save()
  roundedRectPath(ctx, x, y, w, h, 6)
  ctx.fillStyle = '#f0f9ff'
  ctx.fill()
  ctx.strokeStyle = '#0284c7'
  ctx.lineWidth = 1.6
  ctx.stroke()

  // Flechas SPEI
  ctx.strokeStyle = '#0ea5e9'
  ctx.lineWidth = 2
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(x + 9, y + h * 0.4)
  ctx.lineTo(x + 19, y + h * 0.4)
  ctx.lineTo(x + 16, y + h * 0.28)
  ctx.moveTo(x + 19, y + h * 0.4)
  ctx.lineTo(x + 16, y + h * 0.52)
  ctx.stroke()

  ctx.strokeStyle = '#0369a1'
  ctx.beginPath()
  ctx.moveTo(x + 20, y + h * 0.64)
  ctx.lineTo(x + 10, y + h * 0.64)
  ctx.lineTo(x + 13, y + h * 0.52)
  ctx.moveTo(x + 10, y + h * 0.64)
  ctx.lineTo(x + 13, y + h * 0.76)
  ctx.stroke()

  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#0c4a6e'
  ctx.font = 'italic 900 16px Inter, system-ui, sans-serif'
  ctx.fillText('SPEI', x + 26, y + h * 0.54)
  ctx.fillStyle = '#0284c7'
  ctx.font = '800 8px Inter, system-ui, sans-serif'
  ctx.fillText('®', x + 70, y + h * 0.34)
  ctx.restore()
}

/**
 * Dibuja el emblema vectorial de Scotiabank (globo + S estilizada en rojo) en el PDF.
 */
export function drawScotiabankMarkOnCanvas(ctx, cx, cy, r = 11) {
  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.fillStyle = '#ec111a'
  ctx.fill()

  ctx.strokeStyle = 'rgba(255,255,255,0.92)'
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.arc(cx, cy, r * 0.6, 0, Math.PI * 2)
  ctx.stroke()

  ctx.beginPath()
  ctx.ellipse(cx, cy, r * 0.28, r * 0.6, 0, 0, Math.PI * 2)
  ctx.stroke()

  ctx.beginPath()
  ctx.moveTo(cx - r * 0.6, cy)
  ctx.lineTo(cx + r * 0.6, cy)
  ctx.stroke()

  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 2.1
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(cx + r * 0.25, cy - r * 0.42)
  ctx.bezierCurveTo(cx - r * 0.4, cy - r * 0.55, cx - r * 0.42, cy - r * 0.05, cx, cy)
  ctx.bezierCurveTo(cx + r * 0.42, cy + r * 0.05, cx + r * 0.4, cy + r * 0.55, cx - r * 0.28, cy + r * 0.42)
  ctx.stroke()
  ctx.restore()
}

/**
 * Dibuja el logotipo vectorial de Mercado Pago (óvalo azul con apretón + wordmark) en el PDF.
 */
export function drawMercadoPagoLogoOnCanvas(ctx, centerX, y, height = 28) {
  ctx.save()
  const iconW = Math.round(height * 1.42)
  const iconH = height
  const totalW = iconW + 78
  const startX = centerX - totalW / 2

  // Óvalo oficial Mercado Pago
  roundedRectPath(ctx, startX, y, iconW, iconH, iconH / 2)
  ctx.fillStyle = '#009ee3'
  ctx.fill()

  roundedRectPath(ctx, startX + 2, y + 2, iconW - 4, iconH - 4, (iconH - 4) / 2)
  ctx.strokeStyle = 'rgba(255,255,255,0.92)'
  ctx.lineWidth = 1.5
  ctx.stroke()

  // Apretón de manos estilizado blanco
  const sx = iconW / 42
  const sy = iconH / 30
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 2
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(startX + 9.5 * sx, y + 15 * sy)
  ctx.lineTo(startX + 15.5 * sx, y + 11 * sy)
  ctx.lineTo(startX + 21 * sx, y + 14 * sy)
  ctx.lineTo(startX + 26.5 * sx, y + 11 * sy)
  ctx.lineTo(startX + 32.5 * sx, y + 14.8 * sy)
  ctx.stroke()

  ctx.beginPath()
  ctx.moveTo(startX + 12.5 * sx, y + 17.5 * sy)
  ctx.lineTo(startX + 21 * sx, y + 21.5 * sy)
  ctx.lineTo(startX + 29.5 * sx, y + 17.5 * sy)
  ctx.stroke()

  // Wordmark "mercado pago"
  const textX = startX + iconW + 8
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = '#002d62'
  ctx.font = '800 13px "Plus Jakarta Sans", Inter, sans-serif'
  ctx.fillText('mercado', textX, y + 12)
  ctx.fillStyle = '#009ee3'
  ctx.font = '900 14px "Plus Jakarta Sans", Inter, sans-serif'
  ctx.fillText('pago', textX, y + 25)
  ctx.restore()
}

/**
 * Dibuja los mini badges vectoriales VISA, Mastercard y OXXO centrados en una fila.
 */
export function drawPaymentMethodBadgesOnCanvas(ctx, centerX, y) {
  ctx.save()
  const gap = 8
  const visaW = 46
  const mcW = 42
  const oxxoW = 48
  const h = 22
  const totalW = visaW + mcW + oxxoW + gap * 2
  let x = centerX - totalW / 2

  // 1. VISA
  roundedRectPath(ctx, x, y, visaW, h, 4.5)
  ctx.fillStyle = '#ffffff'
  ctx.fill()
  ctx.strokeStyle = '#cbd5e1'
  ctx.lineWidth = 1.2
  ctx.stroke()
  ctx.fillStyle = '#f7b600'
  ctx.fillRect(x + 6, y + 5, 5, 3)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#1a1f71'
  ctx.font = 'italic 900 11.5px Inter, sans-serif'
  ctx.fillText('VISA', x + visaW / 2 + 1, y + h / 2 + 1)
  x += visaW + gap

  // 2. Mastercard
  roundedRectPath(ctx, x, y, mcW, h, 4.5)
  ctx.fillStyle = '#ffffff'
  ctx.fill()
  ctx.strokeStyle = '#cbd5e1'
  ctx.lineWidth = 1.2
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(x + 16, y + h / 2, 6, 0, Math.PI * 2)
  ctx.fillStyle = '#eb001b'
  ctx.fill()
  ctx.beginPath()
  ctx.arc(x + 26, y + h / 2, 6, 0, Math.PI * 2)
  ctx.fillStyle = '#f79e1b'
  ctx.fill()
  ctx.save()
  ctx.beginPath()
  ctx.arc(x + 16, y + h / 2, 6, 0, Math.PI * 2)
  ctx.clip()
  ctx.beginPath()
  ctx.arc(x + 26, y + h / 2, 6, 0, Math.PI * 2)
  ctx.fillStyle = '#ff5f00'
  ctx.fill()
  ctx.restore()
  x += mcW + gap

  // 3. OXXO
  roundedRectPath(ctx, x, y, oxxoW, h, 4.5)
  ctx.fillStyle = '#e30613'
  ctx.fill()
  ctx.strokeStyle = '#b91c1c'
  ctx.lineWidth = 1.2
  ctx.stroke()
  ctx.fillStyle = '#ffd100'
  ctx.fillRect(x + 3, y + 2.5, oxxoW - 6, 2.2)
  ctx.fillRect(x + 3, y + h - 4.7, oxxoW - 6, 2.2)
  ctx.fillStyle = '#ffffff'
  ctx.font = '900 10px Inter, sans-serif'
  ctx.fillText('OXXO', x + oxxoW / 2, y + h / 2 + 0.5)

  ctx.restore()
}
