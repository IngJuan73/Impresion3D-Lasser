/**
 * Motor de renderizado Canvas para Propuesta Visual de Grabado Láser 360°
 * Simula la ABLACIÓN REAL de pintura en polvo negra dejando al descubierto el
 * acero inoxidable color PLATA cepillado debajo, con reflexión metálica cilíndrica 3D.
 */

import { getTumblerColorZone } from '../data/catalog'

export const VIEWS_360 = [
  { id: 'front', label: 'FRENTE', angleDeg: 0, flipBottle: false },
  { id: 'left', label: 'IZQUIERDA', angleDeg: 90, flipBottle: false },
  { id: 'back', label: 'REVERSO', angleDeg: 180, flipBottle: true },
  { id: 'right', label: 'DERECHA', angleDeg: 270, flipBottle: true },
]

export const LASER_PROCESS_MODES = [
  {
    id: 'etch',
    label: 'Grabado Detallado Plata',
    description: 'Conserva trazos finos y sombreado en acero plata real (ideal ilustraciones).',
  },
  {
    id: 'halftone',
    label: 'Trama Láser (Fotos / ImagR)',
    description: 'Convierte fotos y degradados a trama láser real (Atkinson) sobre acero plata.',
  },
  {
    id: 'vector',
    label: 'Corte Sólido Plata (Logos)',
    description: 'Desgasta pintura en bloque sólido color plata nítido (ideal logos y texto).',
  },
]

export const DEFAULT_360_CONFIG = {
  mode: 'panoramic', // 'panoramic' | 'four-faces'
  processMode: 'etch', // 'etch' | 'halftone' | 'vector'
  panoramicImage: '',
  panoramicName: '',
  faces: {
    front: '',
    left: '',
    back: '',
    right: '',
  },
  rotationDeg: 0,
  verticalScale: 0.92,
  verticalOffset: 0,
  invertArtwork: false,
  contrast: 1.35,
  intensity: 0.96,
  threshold: 38,
  tileRepeatX: 1,
  showHeader: false,
}

const imageCache = new Map()
const tintedTumblerCache = new Map()

function parseHexToRgb(hex) {
  const clean = String(hex || '').replace('#', '').trim()
  if (clean.length === 3) {
    return [
      Number.parseInt(clean[0] + clean[0], 16),
      Number.parseInt(clean[1] + clean[1], 16),
      Number.parseInt(clean[2] + clean[2], 16),
    ]
  }
  if (clean.length === 6) {
    const r = Number.parseInt(clean.slice(0, 2), 16)
    const g = Number.parseInt(clean.slice(2, 4), 16)
    const b = Number.parseInt(clean.slice(4, 6), 16)
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return [r, g, b]
    }
  }
  return null
}

function isNeutralBlackHex(hex) {
  const clean = String(hex || '').trim().toLowerCase()
  return !clean || clean === '#181a1f' || clean === '#000000' || clean === '#111111'
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v))
}

function rgbToHsl(r, g, b) {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const d = max - min
  let h = 0
  const l = (max + min) / 2
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1))

  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6
    else if (max === gn) h = (bn - rn) / d + 2
    else h = (rn - gn) / d + 4
    h = (h * 60 + 360) % 360
  }
  return [h, s, l]
}

function hslToRgb(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = l - c / 2
  let r1 = 0
  let g1 = 0
  let b1 = 0
  if (h < 60) [r1, g1, b1] = [c, x, 0]
  else if (h < 120) [r1, g1, b1] = [x, c, 0]
  else if (h < 180) [r1, g1, b1] = [0, c, x]
  else if (h < 240) [r1, g1, b1] = [0, x, c]
  else if (h < 300) [r1, g1, b1] = [x, 0, c]
  else [r1, g1, b1] = [c, 0, x]

  return [
    Math.round(clamp01(r1 + m) * 255),
    Math.round(clamp01(g1 + m) * 255),
    Math.round(clamp01(b1 + m) * 255),
  ]
}

/**
 * Construye una paleta coordinada multi-tono estilo Owala a partir del color elegido
 * para que tapa, agarradera, botón, cuello roscado y cuerpo se distingan claramente.
 */
function buildMultiTonePalette(rgb) {
  const [h, s, l] = rgbToHsl(rgb[0], rgb[1], rgb[2])
  const isVeryLight = l > 0.8
  const isNearGray = s < 0.08

  const body = rgb
  // Cúpula principal de la tapa: tono pastel más claro y suave que el cuerpo
  const dome = hslToRgb(
    (h + 4) % 360,
    isNearGray ? s : clamp01(s * 0.92),
    isVeryLight ? clamp01(l - 0.1) : clamp01(l + 0.09),
  )
  // Cuello roscado ("owala"): tono medio más profundo que separa tapa y cuerpo
  const collar = hslToRgb(
    (h - 4 + 360) % 360,
    isNearGray ? s : clamp01(s * 1.02),
    isVeryLight ? clamp01(l - 0.2) : clamp01(l - 0.13),
  )
  // Tapa superior abatible / boquilla: tono medio-vibrante distinguible de la cúpula
  const spout = hslToRgb(
    (h - 8 + 360) % 360,
    isNearGray ? 0.06 : clamp01(s * 1.08 + 0.03),
    isVeryLight ? 0.72 : clamp01(l - 0.08),
  )
  // Agarradera (carry loop): acento más profundo y elegante que resalta sobre la tapa
  const loop = hslToRgb(
    (h - 12 + 360) % 360,
    isNearGray ? 0.08 : clamp01(s * 1.06 + 0.04),
    isVeryLight ? 0.56 : clamp01(l - 0.24),
  )
  // Botón lateral de apertura: acento contrastante limpio
  const button = hslToRgb(
    (h + 12) % 360,
    isNearGray ? 0.04 : clamp01(s * 0.72),
    l > 0.68 ? clamp01(l - 0.28) : clamp01(l + 0.22),
  )

  return { body, dome, collar, spout, loop, button }
}

/**
 * Clasifica cada píxel del termo Owala FreeSip en su pieza física correspondiente
 * (boquilla, agarradera, botón, cúpula, cuello roscado o cuerpo) respetando flipX en vistas 360°.
 */
function classifyOwalaPart(nx, ny, isFlipped = false) {
  if (ny >= 0.241) return 'body'
  if (ny >= 0.197) return 'collar'

  const mx = isFlipped ? 1 - nx : nx

  // Botón lateral de apertura (rectángulo bajo el extremo derecho de la agarradera)
  if (mx >= 0.585 && mx <= 0.642 && ny >= 0.166 && ny <= 0.194) {
    return 'button'
  }

  // Agarradera curva diagonal (carry loop) cruzando sobre la tapa
  if (mx >= 0.4 && mx <= 0.656) {
    const t = clamp01((mx - 0.4) / 0.256)
    const loopCenterY = 0.088 + 0.07 * Math.pow(t, 1.18)
    const halfBand = 0.014 + 0.008 * t
    if (Math.abs(ny - loopCenterY) <= halfBand) {
      return 'loop'
    }
    // Tapa superior abatible (boquilla) encima del arco de la agarradera
    if (ny < loopCenterY - halfBand) {
      return 'spout'
    }
  } else if (ny < 0.092) {
    return 'spout'
  }

  return 'dome'
}

/**
 * Recolorea de forma realista el cuerpo (y tapa multi-tono en Owala) de un termo negro
 * conservando iluminación cilíndrica 3D, textura mate, costuras entre piezas y aros plata.
 */
export function tintBottleCanvas(sourceCanvas, colorHex, colorZone = null, isFlipped = false) {
  if (!sourceCanvas || isNeutralBlackHex(colorHex)) return sourceCanvas
  const rgb = parseHexToRgb(colorHex)
  if (!rgb) return sourceCanvas

  const w = sourceCanvas.width
  const h = sourceCanvas.height
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.drawImage(sourceCanvas, 0, 0)

  const imgData = ctx.getImageData(0, 0, w, h)
  const data = imgData.data

  const multiToneLid = Boolean(colorZone?.multiToneLid)
  const yStartRatio = colorZone?.yStart ?? (multiToneLid ? 0.045 : 0.24)
  const yEndRatio = colorZone?.yEnd ?? 0.945
  const maxLum = colorZone?.maxLum ?? (multiToneLid ? 145 : 118)
  const yStart = h * yStartRatio
  const yEnd = h * yEndRatio
  const featherY = Math.max(4, h * 0.012)

  const palette = buildMultiTonePalette(rgb)

  for (let y = 0; y < h; y++) {
    if (y < yStart - featherY || y > yEnd + featherY) continue

    let yWeight = 1
    if (y < yStart) {
      yWeight = Math.max(0, (y - (yStart - featherY)) / featherY)
    } else if (y > yEnd) {
      yWeight = Math.max(0, 1 - (y - yEnd) / featherY)
    }
    if (yWeight <= 0) continue

    const ny = y / h

    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      const alpha = data[i + 3]
      if (alpha < 12) continue

      const r = data[i]
      const g = data[i + 1]
      const b = data[i + 2]
      const lum = 0.299 * r + 0.587 * g + 0.114 * b

      // Preservar bordes/aros metálicos plata brillantes y reflejos de tapa transparente
      if (lum > maxLum + 26) continue
      const lumWeight = lum <= maxLum - 12 ? 1 : Math.max(0, 1 - (lum - (maxLum - 12)) / 38)
      const weight = yWeight * lumWeight
      if (weight <= 0.01) continue

      const part = multiToneLid ? classifyOwalaPart(x / w, ny, isFlipped) : 'body'
      const [tr, tg, tb] = palette[part] || palette.body

      const targetLum = 0.299 * tr + 0.587 * tg + 0.114 * tb
      const isLightTarget = targetLum > 175

      // Normalizar sombreado cilíndrico original del termo negro (sombras ~14, brillo ~86)
      // Preserva las líneas oscuras de costura entre tapa, agarradera, cuello y cuerpo
      const t = clamp01((lum - 14) / 72)
      const isCrease = lum < 23 && ny < 0.255
      const creaseMul = isCrease ? 0.62 : 1.0

      const baseMin = isLightTarget ? 0.56 : 0.4
      const baseSpan = isLightTarget ? 0.5 : 0.72
      const lightFactor = (baseMin + baseSpan * Math.pow(t, 0.8)) * creaseMul

      // La agarradera y la boquilla tienen acabado plástico más satinado/brillante que el cuerpo mate
      const specStrength =
        part === 'loop' || part === 'spout'
          ? 54
          : part === 'dome' || part === 'button'
            ? 44
            : isLightTarget
              ? 26
              : 38
      const spec = Math.pow(t, 2.9) * specStrength * creaseMul

      const nr = Math.max(0, Math.min(255, tr * lightFactor + spec))
      const ng = Math.max(0, Math.min(255, tg * lightFactor + spec))
      const nb = Math.max(0, Math.min(255, tb * lightFactor + spec))

      data[i] = Math.round(r * (1 - weight) + nr * weight)
      data[i + 1] = Math.round(g * (1 - weight) + ng * weight)
      data[i + 2] = Math.round(b * (1 - weight) + nb * weight)
    }
  }

  ctx.putImageData(imgData, 0, 0)
  return canvas
}

/**
 * Genera (con caché en memoria) una imagen PNG transparente del termo recolorado
 * para usar en vistas previas, tarjetas de tienda, carrito y cotizaciones PDF.
 */
export async function renderColoredTumblerDataUrl(src, colorHex, colorZone = null) {
  if (!src) return ''
  if (isNeutralBlackHex(colorHex)) return src

  const cacheKey = `v2::${src}::${String(colorHex).trim().toLowerCase()}::${colorZone?.multiToneLid ? 'mt' : 'std'}::${colorZone?.yStart ?? ''}-${colorZone?.yEnd ?? ''}`
  if (tintedTumblerCache.has(cacheKey)) {
    return tintedTumblerCache.get(cacheKey)
  }

  const img = await loadImage(src).catch(() => null)
  if (!img) return src

  const clean = createCleanBottleCanvas(img, false)
  const tinted = tintBottleCanvas(clean, colorHex, colorZone, false)
  const dataUrl = tinted.toDataURL('image/png')
  tintedTumblerCache.set(cacheKey, dataUrl)
  return dataUrl
}

export function loadImage(src) {
  if (!src) return Promise.resolve(null)
  if (imageCache.has(src)) {
    const cached = imageCache.get(src)
    if (cached.complete && cached.naturalWidth > 0) {
      return Promise.resolve(cached)
    }
  }
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      imageCache.set(src, img)
      resolve(img)
    }
    img.onerror = () => reject(new Error(`No se pudo cargar imagen: ${src}`))
    img.src = src
  })
}

/**
 * Detecta automáticamente si una imagen subida tiene fondo blanco/claro (para activar
 * inversión automática y que el láser remueva pintura donde está el dibujo oscuro).
 */
export async function detectLightBackground(dataUrl) {
  const img = await loadImage(dataUrl).catch(() => null)
  if (!img) return false
  const w = Math.min(96, img.naturalWidth || img.width || 64)
  const h = Math.min(96, img.naturalHeight || img.height || 64)
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')
  ctx.drawImage(img, 0, 0, w, h)
  const d = ctx.getImageData(0, 0, w, h).data

  let borderCount = 0
  let lightOpaqueCount = 0
  const check = (x, y) => {
    const i = (y * w + x) * 4
    borderCount++
    if (d[i + 3] > 200) {
      const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]
      if (lum > 210) lightOpaqueCount++
    }
  }

  for (let x = 0; x < w; x += 2) {
    check(x, 0)
    check(x, h - 1)
  }
  for (let y = 0; y < h; y += 2) {
    check(0, y)
    check(w - 1, y)
  }

  return borderCount > 0 && lightOpaqueCount / borderCount > 0.65
}

/**
 * Quita el fondo claro uniforme de una fotografía de producto para integrarla
 * limpiamente sobre el fondo de estudio cálido sin cajas ni bordes.
 */
function createCleanBottleCanvas(img, flipX = false) {
  const w = img.naturalWidth || img.width
  const h = img.naturalHeight || img.height
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')

  if (flipX) {
    ctx.translate(w, 0)
    ctx.scale(-1, 1)
  }
  ctx.drawImage(img, 0, 0, w, h)
  if (flipX) {
    ctx.setTransform(1, 0, 0, 1, 0, 0)
  }

  const imageData = ctx.getImageData(0, 0, w, h)
  const data = imageData.data

  const corners = [
    0,
    (w - 1) * 4,
    (h - 1) * w * 4,
    ((h - 1) * w + (w - 1)) * 4,
  ]
  let bgR = 0
  let bgG = 0
  let bgB = 0
  for (const idx of corners) {
    bgR += data[idx]
    bgG += data[idx + 1]
    bgB += data[idx + 2]
  }
  bgR /= 4
  bgG /= 4
  bgB /= 4

  const visited = new Uint8Array(w * h)
  const queue = new Int32Array(w * h)
  let head = 0
  let tail = 0

  const isBgPixel = (pos) => {
    const i = pos * 4
    const dr = data[i] - bgR
    const dg = data[i + 1] - bgG
    const db = data[i + 2] - bgB
    const dist = Math.sqrt(dr * dr + dg * dg + db * db)
    const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
    return dist < 34 && lum > 185
  }

  const enqueue = (x, y) => {
    const pos = y * w + x
    if (visited[pos]) return
    if (!isBgPixel(pos)) return
    visited[pos] = 1
    queue[tail++] = pos
  }

  for (let x = 0; x < w; x++) {
    enqueue(x, 0)
    enqueue(x, h - 1)
  }
  for (let y = 0; y < h; y++) {
    enqueue(0, y)
    enqueue(w - 1, y)
  }

  while (head < tail) {
    const pos = queue[head++]
    const i = pos * 4
    data[i + 3] = 0

    const x = pos % w
    const y = (pos - x) / w
    if (x > 0) enqueue(x - 1, y)
    if (x < w - 1) enqueue(x + 1, y)
    if (y > 0) enqueue(x, y - 1)
    if (y < h - 1) enqueue(x, y + 1)
  }

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const pos = y * w + x
      if (visited[pos]) continue
      if (
        visited[pos - 1] ||
        visited[pos + 1] ||
        visited[pos - w] ||
        visited[pos + w]
      ) {
        const i = pos * 4
        const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
        if (lum > 175) {
          data[i + 3] = Math.round(data[i + 3] * 0.45)
        }
      }
    }
  }

  ctx.putImageData(imageData, 0, 0)
  return canvas
}

/**
 * Convierte el diseño subido en una MÁSCARA REAL DE ABLACIÓN LÁSER (Uint8Array 0..255):
 * 0   = pintura negra en polvo intacta (sin grabar)
 * 255 = pintura removida por el láser (acero inoxidable color PLATA expuesto)
 */
async function buildLaserAblationMask(config, stripW = 1440, stripH = 520) {
  const rawCanvas = document.createElement('canvas')
  rawCanvas.width = stripW
  rawCanvas.height = stripH
  const rawCtx = rawCanvas.getContext('2d')

  // Dejar transparente para detectar PNGs con canal alpha real
  rawCtx.clearRect(0, 0, stripW, stripH)

  let hasAnyArt = false

  if (config.mode === 'four-faces') {
    const faceOrder = ['front', 'left', 'back', 'right']
    const faceW = stripW / 4
    const loadedFaces = await Promise.all(
      faceOrder.map((key) => loadImage(config.faces?.[key] || '').catch(() => null)),
    )

    loadedFaces.forEach((img, idx) => {
      if (!img) return
      hasAnyArt = true
      const slotX = idx * faceW
      const pad = 16
      const availW = faceW - pad * 2
      const availH = stripH - pad * 2
      const scale = Math.min(availW / img.width, availH / img.height)
      const dw = img.width * scale
      const dh = img.height * scale
      const dx = slotX + (faceW - dw) / 2
      const dy = (stripH - dh) / 2
      rawCtx.drawImage(img, dx, dy, dw, dh)
    })
  } else if (config.panoramicImage) {
    const img = await loadImage(config.panoramicImage).catch(() => null)
    if (img) {
      hasAnyArt = true
      const repeat = Math.max(1, Number(config.tileRepeatX) || 1)
      const tileW = stripW / repeat
      for (let r = 0; r < repeat; r++) {
        rawCtx.drawImage(img, r * tileW, 0, tileW, stripH)
      }
    }
  }

  if (!hasAnyArt) return null

  const d = rawCtx.getImageData(0, 0, stripW, stripH).data
  const totalPx = stripW * stripH
  const luma = new Float32Array(totalPx)
  const alphaMask = new Float32Array(totalPx)

  const contrast = Number(config.contrast) || 1.35
  const threshold = Number(config.threshold) || 38
  const invert = Boolean(config.invertArtwork)
  const processMode = config.processMode || 'etch'

  for (let pos = 0; pos < totalPx; pos++) {
    const i = pos * 4
    const a = d[i + 3] / 255
    alphaMask[pos] = a
    if (a < 0.06) {
      luma[pos] = 0
      continue
    }

    let lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]
    if (invert) {
      lum = 255 - lum
    }
    // Ajuste de contraste para separar pintura negra vs acero expuesto
    lum = (lum - 128) * contrast + 128
    luma[pos] = Math.max(0, Math.min(255, lum))
  }

  const ablation = new Uint8Array(totalPx)

  if (processMode === 'halftone') {
    // Algoritmo Atkinson dithering (estándar profesional de grabado láser en metal / ImagR)
    const buf = new Float32Array(luma)
    const cutoff = Math.max(40, Math.min(215, 118 + (threshold - 38) * 0.8))

    for (let y = 0; y < stripH; y++) {
      for (let x = 0; x < stripW; x++) {
        const pos = y * stripW + x
        if (alphaMask[pos] < 0.15) {
          ablation[pos] = 0
          continue
        }
        const oldVal = buf[pos]
        const newVal = oldVal >= cutoff ? 255 : 0
        ablation[pos] = newVal === 255 ? Math.round(255 * alphaMask[pos]) : 0
        const err = (oldVal - newVal) / 8

        if (x + 1 < stripW) buf[pos + 1] += err
        if (x + 2 < stripW) buf[pos + 2] += err
        if (y + 1 < stripH) {
          const nextRow = pos + stripW
          if (x > 0) buf[nextRow - 1] += err
          buf[nextRow] += err
          if (x + 1 < stripW) buf[nextRow + 1] += err
        }
        if (y + 2 < stripH) {
          buf[pos + stripW * 2] += err
        }
      }
    }
  } else if (processMode === 'vector') {
    // Corte limpio binario con borde suavizado: pintura intacta (0) o acero plata sólido (255)
    const cut = Math.max(15, Math.min(240, 95 + (threshold - 38) * 1.1))
    const feather = 22
    for (let pos = 0; pos < totalPx; pos++) {
      const a = alphaMask[pos]
      if (a < 0.08) continue
      const v = luma[pos]
      if (v <= cut - feather) {
        ablation[pos] = 0
      } else if (v >= cut + feather) {
        ablation[pos] = Math.round(255 * a)
      } else {
        const t = (v - (cut - feather)) / (feather * 2)
        ablation[pos] = Math.round(t * 255 * a)
      }
    }
  } else {
    // 'etch' — Grabado detallado en acero plata: elimina fondo negro y enfatiza trazos plateados
    for (let pos = 0; pos < totalPx; pos++) {
      const a = alphaMask[pos]
      if (a < 0.06) continue
      const v = luma[pos]
      if (v <= threshold) {
        ablation[pos] = 0
        continue
      }
      const norm = (v - threshold) / Math.max(1, 255 - threshold)
      // Curva S-sharp: hace que las zonas grabadas revelen acero plata sólido y brillante
      const etched = Math.pow(norm, 0.68)
      ablation[pos] = Math.round(Math.min(1, etched) * 255 * a)
    }
  }

  return { width: stripW, height: stripH, mask: ablation }
}

/**
 * Evalúa el color metálico real de ACERO INOXIDABLE PLATA cepillado según la
 * curvatura del cilindro (nx ∈ [-1, 1]) y la micro-textura horizontal de cepillado.
 */
function sampleBrushedSilverSteel(nx, cosTheta, py, px) {
  // Perfil de reflexión metálica de estudio sobre un cilindro de acero inoxidable:
  // - borde izq oscuro metálico -> banda especular brillante plata -> acero medio -> banda reflejo -> brillo derecho
  const baseCurve = 0.44 + 0.56 * Math.pow(cosTheta, 0.48)
  const mainSpecular = Math.exp(-Math.pow((nx + 0.27) / 0.22, 2)) * 0.46
  const secondaryRim = Math.exp(-Math.pow((nx - 0.58) / 0.2, 2)) * 0.22
  const darkReflectionBand = Math.exp(-Math.pow((nx - 0.22) / 0.22, 2)) * 0.16

  // Micro-textura horizontal de acero inoxidable cepillado (brushed lathe lines)
  const brushLine =
    (Math.sin(py * 2.15 + Math.sin(px * 0.09) * 1.4) * 0.5 +
      Math.cos(py * 5.3) * 0.5) *
    0.045

  const metalLum = Math.max(
    0.26,
    Math.min(1.0, baseCurve * 0.78 + mainSpecular + secondaryRim - darkReflectionBand + brushLine),
  )

  // Tinte frío-neutro característico del acero inoxidable 304 (color PLATA real, no gris café)
  const r = Math.min(255, Math.round(metalLum * 238))
  const g = Math.min(255, Math.round(metalLum * 242))
  const b = Math.min(255, Math.round(metalLum * 248))
  return [r, g, b]
}

/**
 * Proyecta la máscara de ablación láser sobre el cuerpo cilíndrico/cónico del termo
 * renderizando ACERO INOXIDABLE PLATA REAL donde se removió la pintura negra.
 */
function drawSilverLaserEngraving(ctx, ablationObj, geom, viewAngleDeg, config) {
  if (!ablationObj) return

  const {
    xLeftTop,
    xRightTop,
    xLeftBottom,
    xRightBottom,
    yTop,
    yBottom,
    bowPx = 8,
  } = geom

  const bodyH = Math.max(20, yBottom - yTop)
  const verticalScale = Math.min(1, Math.max(0.35, Number(config.verticalScale) || 0.92))
  const verticalOffset = Math.min(0.22, Math.max(-0.22, Number(config.verticalOffset) || 0))

  const artH = bodyH * verticalScale
  const artYTopBase = yTop + (bodyH - artH) / 2 + bodyH * verticalOffset

  const minX = Math.floor(Math.min(xLeftTop, xLeftBottom))
  const maxX = Math.ceil(Math.max(xRightTop, xRightBottom))
  const minY = Math.floor(yTop)
  const maxY = Math.ceil(yBottom)
  const boxW = Math.max(4, maxX - minX)
  const boxH = Math.max(4, maxY - minY)

  const { width: stripW, height: stripH, mask } = ablationObj
  const intensity = Math.min(1, Math.max(0.35, Number(config.intensity) || 0.96))

  const overlay = document.createElement('canvas')
  overlay.width = boxW
  overlay.height = boxH
  const oCtx = overlay.getContext('2d')
  const outImg = oCtx.createImageData(boxW, boxH)
  const out = outImg.data

  const totalRotDeg = (viewAngleDeg + (Number(config.rotationDeg) || 0)) % 360
  const centerU = ((totalRotDeg / 360) % 1 + 1) % 1

  for (let py = 0; py < boxH; py++) {
    const worldY = minY + py
    const bodyT = (worldY - yTop) / bodyH
    if (bodyT < 0 || bodyT > 1) continue

    const rowLeft = xLeftTop + (xLeftBottom - xLeftTop) * bodyT
    const rowRight = xRightTop + (xRightBottom - xRightTop) * bodyT
    const rowW = rowRight - rowLeft
    if (rowW < 4) continue

    for (let px = 0; px < boxW; px++) {
      const worldX = minX + px
      if (worldX < rowLeft || worldX > rowRight) continue

      const nx = ((worldX - rowLeft) / rowW) * 2 - 1
      if (nx < -0.992 || nx > 0.992) continue

      const theta = Math.asin(nx)
      const cosTheta = Math.cos(theta)

      const curveDrop = (cosTheta - 0.5) * bowPx
      const v = (worldY - (artYTopBase + curveDrop)) / artH
      if (v < 0 || v >= 1) continue

      let u = centerU + theta / (2 * Math.PI)
      u = ((u % 1) + 1) % 1

      const sx = Math.min(stripW - 1, Math.floor(u * stripW))
      const sy = Math.min(stripH - 1, Math.floor(v * stripH))
      const rawAblation = mask[sy * stripW + sx]
      if (rawAblation < 6) continue

      // Relieve micro-biselado: si arriba había pintura intacta, oscurece 12% el borde superior
      // simulando el grosor real del recubrimiento en polvo desgastado por el láser
      const aboveVal = sy > 0 ? mask[(sy - 1) * stripW + sx] : rawAblation
      const bevelShade = aboveVal < 40 && rawAblation > 120 ? 0.84 : 1.0

      const [sr, sg, sb] = sampleBrushedSilverSteel(nx, cosTheta, py, px)
      const edgeFade = Math.min(1, cosTheta * 4.2)

      // Al remover pintura se expone el acero plata completo con opacidad proporcional a la ablación
      const finalAlpha = Math.min(1, (rawAblation / 255) * intensity * edgeFade)

      const oi = (py * boxW + px) * 4
      out[oi] = Math.round(sr * bevelShade)
      out[oi + 1] = Math.round(sg * bevelShade)
      out[oi + 2] = Math.round(sb * bevelShade)
      out[oi + 3] = Math.round(finalAlpha * 255)
    }
  }

  oCtx.putImageData(outImg, 0, 0)
  ctx.drawImage(overlay, minX, minY)
}

/**
 * Renderiza la lámina profesional de propuesta 360° (FRENTE · IZQUIERDA · REVERSO · DERECHA)
 * con grabado láser real en color acero inoxidable PLATA.
 */
export async function render360ProposalSheet({
  canvas,
  tumbler,
  config,
  clientName = '',
  folio = '',
  width = 1600,
  height = 860,
}) {
  const targetCanvas = canvas || document.createElement('canvas')
  targetCanvas.width = width
  targetCanvas.height = height
  const ctx = targetCanvas.getContext('2d')

  // 1. Fondo de estudio cálido neutro (resalta el termo negro y el brillo metálico plata)
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height)
  bgGrad.addColorStop(0, '#e5e0da')
  bgGrad.addColorStop(0.76, '#ddd7cf')
  bgGrad.addColorStop(1, '#cfc8be')
  ctx.fillStyle = bgGrad
  ctx.fillRect(0, 0, width, height)

  const vignette = ctx.createRadialGradient(
    width / 2,
    height * 0.45,
    width * 0.2,
    width / 2,
    height * 0.5,
    width * 0.72,
  )
  vignette.addColorStop(0, 'rgba(255,255,255,0.16)')
  vignette.addColorStop(1, 'rgba(30,24,18,0.12)')
  ctx.fillStyle = vignette
  ctx.fillRect(0, 0, width, height)

  // 2. Encabezado opcional
  const topOffset = config.showHeader ? Math.round(height * 0.08) : Math.round(height * 0.03)
  if (config.showHeader) {
    ctx.fillStyle = '#1e293b'
    ctx.font = `700 ${Math.round(width * 0.015)}px Inter, sans-serif`
    ctx.textAlign = 'left'
    const colorSuffix = config.tumblerColorName ? ` · Color: ${config.tumblerColorName}` : ''
    ctx.fillText(
      `PROPUESTA GRABADO LÁSER 360° (ACERO PLATA) — ${tumbler?.name || 'Termo'}${colorSuffix}`,
      Math.round(width * 0.035),
      Math.round(height * 0.055),
    )

    if (clientName || folio) {
      ctx.fillStyle = '#57534e'
      ctx.font = `600 ${Math.round(width * 0.012)}px Inter, sans-serif`
      ctx.textAlign = 'right'
      ctx.fillText(
        [clientName, folio].filter(Boolean).join(' · '),
        Math.round(width * 0.965),
        Math.round(height * 0.055),
      )
    }
  }

  // 3. Cargar foto base del termo y calcular máscara real de ablación láser
  const baseSrc = tumbler?.studioImage || tumbler?.image
  const [bottleImg, ablationObj] = await Promise.all([
    loadImage(baseSrc),
    buildLaserAblationMask(config),
  ])

  if (!bottleImg) return targetCanvas

  const cleanNormalBase = createCleanBottleCanvas(bottleImg, false)
  const cleanFlippedBase = createCleanBottleCanvas(bottleImg, true)
  const activeColorHex = config?.tumblerColorHex || ''
  const colorZone = getTumblerColorZone(tumbler)
  const cleanNormal = tintBottleCanvas(cleanNormalBase, activeColorHex, colorZone, false)
  const cleanFlipped = tintBottleCanvas(cleanFlippedBase, activeColorHex, colorZone, true)

  const colCount = 4
  const padX = width * 0.035
  const usableW = width - padX * 2
  const slotW = usableW / colCount
  const labelAreaH = height * 0.1
  const bottleMaxH = height - topOffset - labelAreaH - height * 0.03
  const bottleMaxW = slotW * 0.88

  const aspect = bottleImg.width / bottleImg.height
  let drawH = bottleMaxH
  let drawW = drawH * aspect
  if (drawW > bottleMaxW) {
    drawW = bottleMaxW
    drawH = drawW / aspect
  }

  const cyl = tumbler?.cylinder360 || {
    xLeftTop: 0.298,
    xRightTop: 0.664,
    xLeftBottom: 0.298,
    xRightBottom: 0.661,
    yTop: 0.34,
    yBottom: 0.875,
    bowPx: 8,
  }

  VIEWS_360.forEach((view, idx) => {
    const slotCenterX = padX + slotW * (idx + 0.5)
    const drawX = slotCenterX - drawW / 2
    const drawY = topOffset + (bottleMaxH - drawH) / 2

    // Sombra suave realista bajo la base
    const baseY = drawY + drawH * (cyl.shadowY || 0.935)
    const shadowRx = drawW * (cyl.shadowRx || 0.22)
    const shadowRy = drawH * 0.022
    ctx.save()
    const shGrad = ctx.createRadialGradient(
      slotCenterX,
      baseY,
      shadowRx * 0.15,
      slotCenterX,
      baseY,
      shadowRx * 1.15,
    )
    shGrad.addColorStop(0, 'rgba(20, 18, 16, 0.34)')
    shGrad.addColorStop(0.65, 'rgba(20, 18, 16, 0.14)')
    shGrad.addColorStop(1, 'rgba(20, 18, 16, 0)')
    ctx.fillStyle = shGrad
    ctx.beginPath()
    ctx.ellipse(slotCenterX, baseY, shadowRx * 1.15, shadowRy, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()

    const shouldFlip = Boolean(tumbler?.asymmetricLid && view.flipBottle)
    const sprite = shouldFlip ? cleanFlipped : cleanNormal
    ctx.drawImage(sprite, drawX, drawY, drawW, drawH)

    const xLT = shouldFlip ? 1 - cyl.xRightTop : cyl.xLeftTop
    const xRT = shouldFlip ? 1 - cyl.xLeftTop : cyl.xRightTop
    const xLB = shouldFlip ? 1 - cyl.xRightBottom : cyl.xLeftBottom
    const xRB = shouldFlip ? 1 - cyl.xLeftBottom : cyl.xRightBottom

    const geom = {
      xLeftTop: drawX + drawW * xLT,
      xRightTop: drawX + drawW * xRT,
      xLeftBottom: drawX + drawW * xLB,
      xRightBottom: drawX + drawW * xRB,
      yTop: drawY + drawH * cyl.yTop,
      yBottom: drawY + drawH * cyl.yBottom,
      bowPx: (cyl.bowPx || 8) * (width / 1600),
    }

    drawSilverLaserEngraving(ctx, ablationObj, geom, view.angleDeg, config)

    ctx.fillStyle = '#292524'
    ctx.font = `700 ${Math.round(width * 0.0155)}px Inter, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(view.label, slotCenterX, height - labelAreaH * 0.45)
  })

  return targetCanvas
}

/**
 * Genera el archivo 360° procesado en Blanco/Negro listo para máquina láser (LightBurn / rotatorio).
 * Negro = donde el láser dispara (desgasta pintura -> plata), Blanco = sin grabar.
 */
export async function renderLaserReadyFile(config) {
  const ablationObj = await buildLaserAblationMask(config, 2400, 860)
  if (!ablationObj) return null

  const { width, height, mask } = ablationObj
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  const imgData = ctx.createImageData(width, height)
  const out = imgData.data

  for (let pos = 0; pos < width * height; pos++) {
    // En LightBurn el negro (0) graba y el blanco (255) no graba
    const burn = 255 - mask[pos]
    const i = pos * 4
    out[i] = burn
    out[i + 1] = burn
    out[i + 2] = burn
    out[i + 3] = 255
  }

  ctx.putImageData(imgData, 0, 0)
  return canvas.toDataURL('image/png')
}

/**
 * Convierte un logo/imagen individual en efecto acero inoxidable plata real (para vista rápida).
 */
export async function renderSingleSilverLogo(dataUrl, invertAuto = true) {
  const img = await loadImage(dataUrl).catch(() => null)
  if (!img) return ''
  const maxSide = 320
  const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1))
  const w = Math.max(1, Math.round(img.width * scale))
  const h = Math.max(1, Math.round(img.height * scale))
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')
  ctx.drawImage(img, 0, 0, w, h)

  const isLightBg = invertAuto ? await detectLightBackground(dataUrl) : false
  const imgData = ctx.getImageData(0, 0, w, h)
  const d = imgData.data

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      const a = d[i + 3] / 255
      if (a < 0.08) {
        d[i + 3] = 0
        continue
      }
      let lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]
      if (isLightBg) lum = 255 - lum
      lum = Math.max(0, Math.min(255, (lum - 128) * 1.45 + 128))
      if (lum < 45) {
        d[i + 3] = 0
        continue
      }
      const nx = (x / Math.max(1, w - 1)) * 1.1 - 0.55
      const cosTheta = Math.cos(Math.asin(Math.max(-0.9, Math.min(0.9, nx))))
      const [sr, sg, sb] = sampleBrushedSilverSteel(nx, cosTheta, y, x)
      const strength = Math.pow((lum - 45) / 210, 0.72)
      d[i] = sr
      d[i + 1] = sg
      d[i + 2] = sb
      d[i + 3] = Math.round(Math.min(1, strength * a) * 255)
    }
  }

  ctx.putImageData(imgData, 0, 0)
  return c.toDataURL('image/png')
}
