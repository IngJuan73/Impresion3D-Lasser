import {
  getEngravingFontMeta,
  getEngravingPositionLabel,
  getStatusMeta,
  getTumblerColorZone,
  isDefaultBlackColor,
} from '../data/catalog'
import {
  buildBankBridgeUrl,
  drawQrCodeOnCanvas,
  getEffectiveCardPaymentUrl,
  isBankBridgeEnabled,
} from './bankBridge'
import { isMercadoPagoRuntimeEnabled } from './mercadoPago'
import {
  drawMercadoPagoLogoOnCanvas,
  drawPaymentMethodBadgesOnCanvas,
  drawScotiabankMarkOnCanvas,
  drawSpeiLogoOnCanvas,
} from './paymentLogosCanvas'
import { renderColoredTumblerDataUrl } from './render360Mockup'
import {
  buildWhatsAppDirectUrl,
  buildWhatsAppQuoteText,
  calculateItemTotals,
  formatCleanDesignName,
  formatMXN,
  getItemBreakdownLabels,
  getQuoteTermsNote,
  getSummaryRowLabels,
  is3DQuoteOrder,
  isBreakdownOrder,
  splitBreakdownItems,
} from './pricing'

const PAGE_W_PT = 612 // Carta: 8.5 in * 72 pt
const PAGE_H_PT = 792 // Carta: 11 in * 72 pt
const SCALE = 2.2
const CANVAS_W = Math.round(PAGE_W_PT * SCALE) // 1346 px
const CANVAS_H = Math.round(PAGE_H_PT * SCALE) // 1742 px

function loadImageSafe(src) {
  if (!src) return Promise.resolve(null)
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

function formatClabeReadable(rawClabe) {
  const digits = String(rawClabe || '').replace(/\D/g, '')
  if (digits.length === 18) {
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6, 10)} ${digits.slice(10, 14)} ${digits.slice(14, 18)}`
  }
  return rawClabe || ''
}

function formatUnits(count) {
  return `${count} ${count === 1 ? 'pza' : 'pzas'}`
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

function drawImageContain(ctx, img, x, y, w, h) {
  if (!img || !img.width || !img.height) return
  const ratio = Math.min(w / img.width, h / img.height)
  const dw = img.width * ratio
  const dh = img.height * ratio
  const dx = x + (w - dw) / 2
  const dy = y + (h - dh) / 2
  ctx.drawImage(img, dx, dy, dw, dh)
}

function wrapTextLines(ctx, text, maxWidth) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return []
  const lines = []
  let current = words[0]
  for (let i = 1; i < words.length; i++) {
    const test = `${current} ${words[i]}`
    if (ctx.measureText(test).width <= maxWidth) {
      current = test
    } else {
      lines.push(current)
      current = words[i]
    }
  }
  lines.push(current)
  return lines
}

function drawBrandLogoVector(ctx, x, y, size) {
  ctx.save()
  ctx.translate(x, y)
  const s = size / 64
  ctx.scale(s, s)

  // Base redondeada obsidiana
  drawRoundedRect(ctx, 2, 2, 60, 60, 15)
  const bg = ctx.createLinearGradient(6, 4, 58, 60)
  bg.addColorStop(0, '#172033')
  bg.addColorStop(1, '#090d16')
  ctx.fillStyle = bg
  ctx.fill()
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)'
  ctx.lineWidth = 1.6
  ctx.stroke()

  // Marco impresora 3D
  ctx.strokeStyle = '#e2e8f0'
  ctx.lineWidth = 2.6
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(15, 48)
  ctx.lineTo(15, 18)
  ctx.quadraticCurveTo(15, 14, 19, 14)
  ctx.lineTo(45, 14)
  ctx.quadraticCurveTo(49, 14, 49, 18)
  ctx.lineTo(49, 48)
  ctx.stroke()

  // Cama
  ctx.beginPath()
  ctx.moveTo(12, 49.5)
  ctx.lineTo(52, 49.5)
  ctx.stroke()

  // Riel + cabezal dorado
  ctx.strokeStyle = '#64748b'
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.moveTo(16.5, 21)
  ctx.lineTo(47.5, 21)
  ctx.stroke()

  drawRoundedRect(ctx, 26.5, 16.5, 11, 7, 2)
  ctx.fillStyle = '#f59e0b'
  ctx.fill()

  ctx.fillStyle = '#fde68a'
  ctx.beginPath()
  ctx.moveTo(29.5, 23.5)
  ctx.lineTo(34.5, 23.5)
  ctx.lineTo(32, 27.5)
  ctx.closePath()
  ctx.fill()

  // Cubo isométrico 3D
  ctx.fillStyle = '#f59e0b'
  ctx.beginPath()
  ctx.moveTo(32, 30.8)
  ctx.lineTo(41, 35.6)
  ctx.lineTo(32, 40.4)
  ctx.lineTo(23, 35.6)
  ctx.closePath()
  ctx.fill()

  ctx.fillStyle = '#cbd5e1'
  ctx.beginPath()
  ctx.moveTo(23, 35.6)
  ctx.lineTo(32, 40.4)
  ctx.lineTo(32, 48.5)
  ctx.lineTo(23, 43.8)
  ctx.closePath()
  ctx.fill()

  ctx.fillStyle = '#64748b'
  ctx.beginPath()
  ctx.moveTo(41, 35.6)
  ctx.lineTo(32, 40.4)
  ctx.lineTo(32, 48.5)
  ctx.lineTo(41, 43.8)
  ctx.closePath()
  ctx.fill()

  ctx.restore()
}

function createBlankPageCanvas() {
  const c = document.createElement('canvas')
  c.width = CANVAS_W
  c.height = CANVAS_H
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
  return { canvas: c, ctx }
}

function drawPageFooter(ctx, business, order, pageNum, totalPages) {
  const footerY = CANVAS_H - 64
  ctx.fillStyle = '#f8fafc'
  ctx.fillRect(0, footerY, CANVAS_W, 64)
  ctx.strokeStyle = '#e2e8f0'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(0, footerY)
  ctx.lineTo(CANVAS_W, footerY)
  ctx.stroke()

  ctx.fillStyle = '#64748b'
  ctx.font = '600 19px Inter, system-ui, sans-serif'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText(
    `${business?.name || 'Ingeniebros 3D'} · Impresión 3D y Grabado Láser Personalizado`,
    64,
    footerY + 32,
  )

  ctx.textAlign = 'right'
  ctx.fillText(
    `Folio ${order.folio}${totalPages > 1 ? ` · Página ${pageNum} de ${totalPages}` : ''}`,
    CANVAS_W - 64,
    footerY + 32,
  )
}

function dataUrlToUint8Array(dataUrl) {
  const base64 = dataUrl.split(',')[1] || ''
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

function escapePdfWinAnsi(str) {
  return String(str || '')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/[^\x20-\x7E]/g, (ch) => {
      const code = ch.charCodeAt(0)
      if (code >= 0xa0 && code <= 0xff) {
        return `\\${code.toString(8).padStart(3, '0')}`
      }
      return ''
    })
}

/**
 * Construye la URL funcional que abre la pantalla instantánea de "Copiar CLABE" de Ingeniebros 3D.
 */
function buildCopyClabeLinkUrl(business, order) {
  const cleanClabe = String(business?.bankClabe || '').replace(/\s+/g, '')
  if (!cleanClabe) return ''

  let base = String(business?.publicUrl || '').trim().replace(/\/+$/, '')
  if (!base && typeof window !== 'undefined' && window.location?.origin) {
    const pathname = window.location.pathname.replace(/\/+$/, '')
    base = `${window.location.origin}${pathname}`
  }
  if (!base) return ''

  const params = new URLSearchParams({
    'copiar-clabe': '1',
    clabe: cleanClabe,
    titular: business?.bankHolder || '',
    banco: business?.bankName || 'Scotiabank',
    folio: order?.folio || '',
    monto: String(order?.totals?.total || 0),
    empresa: business?.name || 'Ingeniebros 3D',
  })
  return `${base}/?${params.toString()}`
}

/**
 * Empaqueta uno o varios canvas JPEG + capa real de texto seleccionable + botones/enlaces PDF clicables
 * en un archivo PDF 1.4 100% estándar sin dependencias externas.
 */
function buildPdfBytesFromPages(pageEntries) {
  const encoder = new TextEncoder()
  const chunks = []
  let byteLength = 0

  const pushStr = (str) => {
    const arr = encoder.encode(str)
    chunks.push(arr)
    byteLength += arr.length
  }

  const pushBytes = (arr) => {
    chunks.push(arr)
    byteLength += arr.length
  }

  const offsets = []
  let nextObjId = 4 // 1=Catalog, 2=Pages, 3=Font Courier

  // Pre-asignar IDs para cada página, su imagen, su stream y sus enlaces clicables
  const layout = pageEntries.map((entry) => {
    const imgObj = nextObjId++
    const contentObj = nextObjId++
    const annotObjs = (entry.links || []).map((link) => ({
      id: nextObjId++,
      link,
    }))
    const pageObj = nextObjId++
    return { entry, imgObj, contentObj, annotObjs, pageObj }
  })

  const totalObjs = nextObjId - 1

  const markObj = (objNum) => {
    offsets[objNum] = byteLength
  }

  // Cabecera PDF 1.4 + marca binaria
  pushStr('%PDF-1.4\n')
  pushBytes(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]))

  const kidsRefs = layout.map((p) => `${p.pageObj} 0 R`)

  markObj(1)
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n')

  markObj(2)
  pushStr(`2 0 obj\n<< /Type /Pages /Kids [${kidsRefs.join(' ')}] /Count ${layout.length} >>\nendobj\n`)

  markObj(3)
  pushStr('3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>\nendobj\n')

  layout.forEach((p, k) => {
    const { canvas, textOverlays = [] } = p.entry
    const jpegUrl = canvas.toDataURL('image/jpeg', 0.92)
    const jpegBytes = dataUrlToUint8Array(jpegUrl)
    const imgName = `/Im${k + 1}`

    markObj(p.imgObj)
    pushStr(
      `${p.imgObj} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`,
    )
    pushBytes(jpegBytes)
    pushStr('\nendstream\nendobj\n')

    const textCmds = textOverlays
      .filter((t) => t.text)
      .map((t) => {
        const pdfX = (t.x / SCALE).toFixed(2)
        const pdfY = (PAGE_H_PT - t.y / SCALE).toFixed(2)
        const fontPt = Math.max(7, t.size / SCALE).toFixed(2)
        return `BT /F1 ${fontPt} Tf 3 Tr 1 0 0 1 ${pdfX} ${pdfY} Tm (${escapePdfWinAnsi(t.text)}) Tj ET`
      })
      .join('\n')

    const contentStream = `q\n${PAGE_W_PT} 0 0 ${PAGE_H_PT} 0 0 cm\n${imgName} Do\nQ\n${textCmds}\n`
    const contentBytes = encoder.encode(contentStream)
    markObj(p.contentObj)
    pushStr(`${p.contentObj} 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n`)
    pushBytes(contentBytes)
    pushStr('endstream\nendobj\n')

    // Anotaciones de enlaces clicables reales (/Subtype /Link)
    p.annotObjs.forEach(({ id, link }) => {
      const x1 = (link.x / SCALE).toFixed(2)
      const x2 = ((link.x + link.w) / SCALE).toFixed(2)
      const y2 = (PAGE_H_PT - link.y / SCALE).toFixed(2)
      const y1 = (PAGE_H_PT - (link.y + link.h) / SCALE).toFixed(2)
      markObj(id)
      pushStr(
        `${id} 0 obj\n<< /Type /Annot /Subtype /Link /Rect [${x1} ${y1} ${x2} ${y2}] /Border [0 0 0] /A << /Type /Action /S /URI /URI (${escapePdfWinAnsi(link.url)}) >> >>\nendobj\n`,
      )
    })

    const annotsField =
      p.annotObjs.length > 0
        ? ` /Annots [${p.annotObjs.map((a) => `${a.id} 0 R`).join(' ')}]`
        : ''

    markObj(p.pageObj)
    pushStr(
      `${p.pageObj} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W_PT} ${PAGE_H_PT}] /Resources << /XObject << ${imgName} ${p.imgObj} 0 R >> /Font << /F1 3 0 R >> >> /Contents ${p.contentObj} 0 R${annotsField} >>\nendobj\n`,
    )
  })

  const xrefOffset = byteLength
  pushStr(`xref\n0 ${totalObjs + 1}\n`)
  pushStr('0000000000 65535 f \n')
  for (let i = 1; i <= totalObjs; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`)
  }
  pushStr(`trailer\n<< /Size ${totalObjs + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`)

  const out = new Uint8Array(byteLength)
  let pos = 0
  for (const part of chunks) {
    out.set(part, pos)
    pos += part.length
  }
  return out
}

export function buildQuotePdfFilename(order, client, business) {
  const safeBrand = (business?.name || 'Ingeniebros-3D')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  const safeClient = (client?.name || 'Cliente')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return `Cotizacion-${safeBrand}-${order.folio}-${safeClient}.pdf`
}

/**
 * Genera el archivo PDF real (objeto File application/pdf) con el diseño ejecutivo de Ingeniebros 3D.
 */
export async function generateQuotePdfFile({
  order,
  client,
  business,
  includeBankDetails = true,
}) {
  const padX = 64
  const contentW = CANVAS_W - padX * 2
  const maxBodyY = CANVAS_H - 96
  const breakdownOrder = isBreakdownOrder(order)
  const is3DOrder = is3DQuoteOrder(order)
  const termsNote = getQuoteTermsNote(order, business)
  const validityDays = Number(business?.quoteValidityDays) || 7
  const projectMeta = order.projectMeta || order.totals?.projectMeta || {}
  const { pieces: breakdownPieces, accessories: breakdownAccessories } = breakdownOrder
    ? splitBreakdownItems(order.items || [])
    : { pieces: [], accessories: [] }

  // Precargar imágenes de todos los items (con color aplicado si el termo no es negro base)
  const [itemAssets, assembledImg] = await Promise.all([
    Promise.all(
      order.items.map(async (item) => {
        const isTumbler =
          item.itemKind !== 'impresion-3d' &&
          item.itemKind !== 'pieza-desglose' &&
          item.itemKind !== 'accesorio-componente'
        const tumblerSrc =
          isTumbler && !isDefaultBlackColor(item.tumblerColorHex)
            ? await renderColoredTumblerDataUrl(
                item.tumblerImage,
                item.tumblerColorHex,
                getTumblerColorZone(item.tumblerId),
              )
            : item.tumblerImage
        return {
          id: item.id,
          tumblerImg: await loadImageSafe(tumblerSrc),
          designImg: await loadImageSafe(item.engravingDesignImage),
          proposalImg: await loadImageSafe(item.proposal360Image),
        }
      }),
    ),
    breakdownOrder && projectMeta.assembledImage
      ? loadImageSafe(projectMeta.assembledImage)
      : Promise.resolve(null),
  ])
  const itemAssetsById = new Map(itemAssets.map((a) => [a.id, a]))

  const pages = []
  let current = { ...createBlankPageCanvas(), textOverlays: [], links: [] }
  pages.push(current)
  let y = 0

  const addSelectableText = (text, x, baselineY, sizePx) => {
    if (!text) return
    current.textOverlays.push({ text: String(text), x, y: baselineY, size: sizePx })
  }

  const addClickableLink = (x, yTop, w, h, url) => {
    if (!url) return
    current.links.push({ x, y: yTop, w, h, url })
  }

  const ensureSpace = (neededHeight) => {
    if (y + neededHeight > maxBodyY) {
      current = { ...createBlankPageCanvas(), textOverlays: [], links: [] }
      pages.push(current)
      const { ctx } = current
      // Encabezado compacto en páginas siguientes
      ctx.fillStyle = '#090d16'
      ctx.fillRect(0, 0, CANVAS_W, 92)
      ctx.fillStyle = '#f59e0b'
      ctx.fillRect(0, 92, CANVAS_W, 5)
      drawBrandLogoVector(ctx, padX, 18, 56)
      ctx.fillStyle = '#ffffff'
      ctx.font = '800 26px "Plus Jakarta Sans", Inter, sans-serif'
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      ctx.fillText(business?.name || 'Ingeniebros 3D', padX + 74, 46)
      ctx.fillStyle = '#fbbf24'
      ctx.font = '700 24px "JetBrains Mono", monospace'
      ctx.textAlign = 'right'
      ctx.fillText(`Folio ${order.folio}`, CANVAS_W - padX, 46)
      ctx.textBaseline = 'alphabetic'
      y = 132
    }
  }

  // 1. CABECERA EJECUTIVA OBSIDIANA
  {
    const { ctx } = current
    const headerH = 210
    ctx.fillStyle = '#090d16'
    ctx.fillRect(0, 0, CANVAS_W, headerH)
    ctx.fillStyle = '#f59e0b'
    ctx.fillRect(0, headerH, CANVAS_W, 7)

    drawBrandLogoVector(ctx, padX, 48, 112)

    ctx.textAlign = 'left'
    ctx.textBaseline = 'alphabetic'
    ctx.fillStyle = '#fbbf24'
    ctx.font = '700 18px Inter, sans-serif'
    ctx.fillText(
      breakdownOrder
        ? 'COTIZACIÓN FORMAL · IMPRESIÓN 3D · DESGLOSE POR PIEZA Y ENSAMBLE'
        : is3DOrder
          ? 'COTIZACIÓN FORMAL · IMPRESIÓN 3D PERSONALIZADA'
          : 'COTIZACIÓN FORMAL · GRABADO LÁSER',
      padX + 136,
      78,
    )

    ctx.fillStyle = '#ffffff'
    ctx.font = '800 46px "Plus Jakarta Sans", Inter, sans-serif'
    ctx.fillText(business?.name || 'Ingeniebros 3D', padX + 136, 128)

    ctx.fillStyle = '#cbd5e1'
    ctx.font = '500 21px Inter, sans-serif'
    ctx.fillText(
      business?.tagline || 'Impresión 3D y Grabado Láser Personalizado',
      padX + 136,
      160,
    )

    // Caja de folio derecha
    const boxW = 340
    const boxH = 128
    const boxX = CANVAS_W - padX - boxW
    const boxY = 40
    drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 18)
    ctx.fillStyle = 'rgba(255,255,255,0.06)'
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,0.14)'
    ctx.lineWidth = 2
    ctx.stroke()

    ctx.textAlign = 'right'
    ctx.fillStyle = '#94a3b8'
    ctx.font = '700 17px Inter, sans-serif'
    ctx.fillText('FOLIO DE PEDIDO', boxX + boxW - 24, boxY + 34)

    ctx.fillStyle = '#fbbf24'
    ctx.font = '800 38px "JetBrains Mono", monospace'
    ctx.fillText(order.folio, boxX + boxW - 24, boxY + 80)

    const statusMeta = getStatusMeta(order.status)
    ctx.fillStyle = '#e2e8f0'
    ctx.font = '700 17px Inter, sans-serif'
    ctx.fillText(`ESTATUS: ${statusMeta.label.toUpperCase()}`, boxX + boxW - 24, boxY + 110)

    y = headerH + 7
  }

  // 2. BANDA DE METADATOS (4 COLUMNAS)
  {
    const { ctx } = current
    const metaH = 114
    ctx.fillStyle = '#f8fafc'
    ctx.fillRect(0, y, CANVAS_W, metaH)
    ctx.strokeStyle = '#e2e8f0'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(0, y + metaH)
    ctx.lineTo(CANVAS_W, y + metaH)
    ctx.stroke()

    const createdDate = new Date(order.createdAt)
    const validityDays = Number(business?.quoteValidityDays) || 7
    const validUntil = new Date(createdDate.getTime() + validityDays * 24 * 60 * 60 * 1000)
    const fmtDate = (d) =>
      d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })

    const colW = contentW / 4
    const cols = [
      {
        label: 'PREPARADO PARA',
        value: client?.name || 'Cliente general',
        sub: client?.company || '',
        align: 'left',
      },
      {
        label: 'CONTACTO',
        value: client?.phone || '—',
        sub: client?.email || '',
        align: 'left',
      },
      {
        label: 'EMISIÓN / VIGENCIA',
        value: fmtDate(createdDate),
        sub: `Válida al ${fmtDate(validUntil)}`,
        align: 'left',
      },
      {
        label: 'ENTREGA ESTIMADA',
        value: order.deliveryDate || 'Por confirmar',
        sub: `Volumen: ${formatUnits(order.totals.totalUnits)}`,
        align: 'right',
      },
    ]

    cols.forEach((col, i) => {
      const cx = col.align === 'right' ? padX + contentW : padX + i * colW
      ctx.textAlign = col.align
      ctx.fillStyle = '#94a3b8'
      ctx.font = '700 16px Inter, sans-serif'
      ctx.fillText(col.label, cx, y + 34)

      ctx.fillStyle = '#0f172a'
      ctx.font = '800 22px Inter, sans-serif'
      ctx.fillText(col.value.slice(0, 28), cx, y + 66)

      if (col.sub) {
        ctx.fillStyle = '#64748b'
        ctx.font = '500 18px Inter, sans-serif'
        ctx.fillText(col.sub.slice(0, 32), cx, y + 92)
      }
    })

    y += metaH + 34
  }

  if (breakdownOrder) {
    // 3A. BANNER DEL PROYECTO / PIEZA FINAL
    if (projectMeta.projectName || projectMeta.projectSubtitle) {
      const bannerH = projectMeta.projectSubtitle ? 104 : 78
      ensureSpace(bannerH + 18)
      const { ctx } = current
      drawRoundedRect(ctx, padX, y, contentW, bannerH, 16)
      ctx.fillStyle = '#f8fafc'
      ctx.fill()
      ctx.strokeStyle = '#cbd5e1'
      ctx.lineWidth = 2
      ctx.stroke()

      ctx.textAlign = 'left'
      ctx.fillStyle = '#64748b'
      ctx.font = '700 15px Inter, sans-serif'
      ctx.fillText('PROYECTO / PIEZA FINAL ARMADA', padX + 24, y + 30)

      ctx.fillStyle = '#0f172a'
      ctx.font = '800 28px "Plus Jakarta Sans", Inter, sans-serif'
      ctx.fillText((projectMeta.projectName || 'Cotización Desglosada').slice(0, 52), padX + 24, y + 64)

      if (projectMeta.projectSubtitle) {
        ctx.fillStyle = '#475569'
        ctx.font = '500 18px Inter, sans-serif'
        ctx.fillText(projectMeta.projectSubtitle.slice(0, 82), padX + 24, y + 90)
      }

      ctx.textAlign = 'right'
      ctx.fillStyle = '#0f172a'
      ctx.font = '800 17px Inter, sans-serif'
      const summaryCounts = `${breakdownPieces.length} ${
        breakdownPieces.length === 1 ? 'PIEZA' : 'PIEZAS'
      }${
        breakdownAccessories.length > 0
          ? ` · ${breakdownAccessories.length} ${
              breakdownAccessories.length === 1 ? 'ACCESORIO' : 'ACCESORIOS'
            }`
          : ''
      }`
      ctx.fillText(summaryCounts, padX + contentW - 24, y + 54)
      y += bannerH + 22
    }

    // 3B. DESGLOSE POR PIEZA
    if (breakdownPieces.length > 0) {
      ensureSpace(90)
      {
        const { ctx } = current
        drawRoundedRect(ctx, padX, y, contentW, 46, 10)
        ctx.fillStyle = '#f1f5f9'
        ctx.fill()
        ctx.fillStyle = '#475569'
        ctx.font = '800 17px Inter, sans-serif'
        ctx.textAlign = 'left'
        ctx.textBaseline = 'middle'
        ctx.fillText('DESGLOSE POR PIEZA, COLOR Y ESPECIFICACIONES', padX + 20, y + 23)
        ctx.textAlign = 'right'
        ctx.fillText('COSTO E IMPORTE (MXN)', padX + contentW - 20, y + 23)
        ctx.textBaseline = 'alphabetic'
        y += 62
      }

      for (let idx = 0; idx < breakdownPieces.length; idx++) {
        const piece = breakdownPieces[idx]
        const assets = itemAssetsById.get(piece.id) || {}
        const calc = calculateItemTotals(piece)
        current.ctx.font = '500 17px Inter, sans-serif'
        const noteLines = piece.specsNotes
          ? wrapTextLines(current.ctx, `Especificaciones: ${piece.specsNotes}`, contentW - 190).slice(0, 2)
          : []
        const cardH = 148 + (noteLines.length > 0 ? noteLines.length * 24 + 14 : 0)

        ensureSpace(cardH + 18)
        const { ctx } = current

        drawRoundedRect(ctx, padX, y, contentW, cardH, 16)
        ctx.fillStyle = '#ffffff'
        ctx.fill()
        ctx.strokeStyle = '#cbd5e1'
        ctx.lineWidth = 2
        ctx.stroke()

        // Miniatura de pieza
        drawRoundedRect(ctx, padX + 20, y + 20, 108, 108, 12)
        ctx.fillStyle = '#f8fafc'
        ctx.fill()
        ctx.strokeStyle = '#e2e8f0'
        ctx.lineWidth = 1.5
        ctx.stroke()
        if (assets.tumblerImg) {
          drawImageContain(ctx, assets.tumblerImg, padX + 26, y + 26, 96, 96)
        } else {
          ctx.textAlign = 'center'
          ctx.fillStyle = '#94a3b8'
          ctx.font = '800 22px "JetBrains Mono", monospace'
          ctx.fillText(`#${idx + 1}`, padX + 74, y + 82)
        }

        // Nombre de pieza
        ctx.textAlign = 'left'
        ctx.fillStyle = '#0f172a'
        ctx.font = '800 25px "Plus Jakarta Sans", Inter, sans-serif'
        ctx.fillText(`${idx + 1}. ${piece.tumblerName}`.slice(0, 42), padX + 148, y + 52)

        // Color dot + nombre + material
        let specX = padX + 148
        if (piece.tumblerColor) {
          ctx.save()
          ctx.beginPath()
          ctx.arc(specX + 9, y + 80, 8, 0, Math.PI * 2)
          ctx.fillStyle = piece.tumblerColorHex || '#18181b'
          ctx.fill()
          ctx.strokeStyle = '#94a3b8'
          ctx.lineWidth = 1.6
          ctx.stroke()
          ctx.restore()
          specX += 24
        }

        const specParts = [
          piece.tumblerColor ? `Color: ${piece.tumblerColor}` : '',
          piece.material ? `Material: ${piece.material}` : '',
          piece.dimensions ? `Medida: ${piece.dimensions}` : '',
        ]
          .filter(Boolean)
          .join('  ·  ')

        ctx.fillStyle = '#334155'
        ctx.font = '600 18px Inter, sans-serif'
        ctx.fillText(specParts.slice(0, 62), specX, y + 86)

        const secondSpecLine = [piece.finish, piece.weightGrams].filter(Boolean).join('  ·  ')
        if (secondSpecLine) {
          ctx.fillStyle = '#64748b'
          ctx.font = '500 17px Inter, sans-serif'
          ctx.fillText(secondSpecLine.slice(0, 66), padX + 148, y + 116)
        }

        // Importe derecha
        ctx.textAlign = 'right'
        ctx.fillStyle = '#0f172a'
        ctx.font = '800 30px "Plus Jakarta Sans", Inter, sans-serif'
        ctx.fillText(formatMXN(calc.lineSubtotal), padX + contentW - 24, y + 56)

        ctx.fillStyle = '#64748b'
        ctx.font = '600 18px Inter, sans-serif'
        ctx.fillText(
          `${formatUnits(calc.quantity)} × ${formatMXN(calc.unitTumblerPrice)}`,
          padX + contentW - 24,
          y + 88,
        )

        if (noteLines.length > 0) {
          ctx.textAlign = 'left'
          ctx.fillStyle = '#475569'
          ctx.font = '500 17px Inter, sans-serif'
          noteLines.forEach((ln, li) => {
            ctx.fillText(ln, padX + 148, y + 144 + li * 24)
          })
        }

        y += cardH + 16
      }
    }

    // 3C. ACCESORIOS Y COMPONENTES REQUERIDOS ABAJO
    if (breakdownAccessories.length > 0) {
      ensureSpace(120)
      {
        const { ctx } = current
        drawRoundedRect(ctx, padX, y, contentW, 46, 10)
        ctx.fillStyle = '#0f172a'
        ctx.fill()
        ctx.fillStyle = '#ffffff'
        ctx.font = '800 16px Inter, sans-serif'
        ctx.textAlign = 'left'
        ctx.textBaseline = 'middle'
        ctx.fillText('ACCESORIOS Y COMPONENTES PARA COMPLETAR LA PIEZA FINAL', padX + 20, y + 23)
        ctx.fillStyle = '#fbbf24'
        ctx.textAlign = 'right'
        ctx.fillText('IMPORTE (MXN)', padX + contentW - 20, y + 23)
        ctx.textBaseline = 'alphabetic'
        y += 58
      }

      for (let idx = 0; idx < breakdownAccessories.length; idx++) {
        const acc = breakdownAccessories[idx]
        const assets = itemAssetsById.get(acc.id) || {}
        const calc = calculateItemTotals(acc)
        const rowH = 82

        ensureSpace(rowH + 12)
        const { ctx } = current

        drawRoundedRect(ctx, padX, y, contentW, rowH, 12)
        ctx.fillStyle = idx % 2 === 0 ? '#ffffff' : '#f8fafc'
        ctx.fill()
        ctx.strokeStyle = '#cbd5e1'
        ctx.lineWidth = 1.6
        ctx.stroke()

        let leftX = padX + 18
        if (assets.tumblerImg) {
          drawRoundedRect(ctx, leftX, y + 11, 60, 60, 8)
          ctx.fillStyle = '#ffffff'
          ctx.fill()
          ctx.strokeStyle = '#e2e8f0'
          ctx.stroke()
          drawImageContain(ctx, assets.tumblerImg, leftX + 4, y + 15, 52, 52)
          leftX += 76
        } else {
          drawRoundedRect(ctx, leftX, y + 21, 46, 40, 8)
          ctx.fillStyle = '#f1f5f9'
          ctx.fill()
          ctx.textAlign = 'center'
          ctx.fillStyle = '#334155'
          ctx.font = '800 17px "JetBrains Mono", monospace'
          ctx.fillText(`A${idx + 1}`, leftX + 23, y + 47)
          leftX += 60
        }

        ctx.textAlign = 'left'
        ctx.fillStyle = '#0f172a'
        ctx.font = '800 21px Inter, sans-serif'
        ctx.fillText(acc.tumblerName.slice(0, 48), leftX, y + 36)

        const accSub = [acc.category, acc.tumblerColor, acc.specsNotes].filter(Boolean).join(' · ')
        if (accSub) {
          ctx.fillStyle = '#64748b'
          ctx.font = '500 17px Inter, sans-serif'
          ctx.fillText(accSub.slice(0, 66), leftX, y + 63)
        }

        ctx.textAlign = 'right'
        ctx.fillStyle = '#0f172a'
        ctx.font = '800 24px "Plus Jakarta Sans", Inter, sans-serif'
        ctx.fillText(formatMXN(calc.lineSubtotal), padX + contentW - 22, y + 38)

        ctx.fillStyle = '#64748b'
        ctx.font = '600 16px Inter, sans-serif'
        ctx.fillText(
          `${calc.quantity} ${acc.unitLabel || 'pza'} × ${formatMXN(calc.unitTumblerPrice)}`,
          padX + contentW - 22,
          y + 63,
        )

        y += rowH + 10
      }

      y += 12
    }

    // 3D. VISTA DE CÓMO SE VERÍA ARMADA
    if (assembledImg || projectMeta.assembledNotes) {
      current.ctx.font = '600 18px Inter, sans-serif'
      const assembledNotesLines = projectMeta.assembledNotes
        ? wrapTextLines(current.ctx, `Detalle del armado: ${projectMeta.assembledNotes}`, contentW - 48).slice(0, 3)
        : []
      const imgAreaH = assembledImg ? 350 : 0
      const notesAreaH = assembledNotesLines.length > 0 ? assembledNotesLines.length * 26 + 24 : 0
      const blockH = 48 + imgAreaH + notesAreaH + 22

      ensureSpace(blockH + 20)
      const { ctx } = current

      drawRoundedRect(ctx, padX, y, contentW, blockH, 16)
      ctx.fillStyle = '#f8fafc'
      ctx.fill()
      ctx.strokeStyle = '#cbd5e1'
      ctx.lineWidth = 2
      ctx.stroke()

      ctx.save()
      drawRoundedRect(ctx, padX, y, contentW, blockH, 16)
      ctx.clip()
      ctx.fillStyle = '#090d16'
      ctx.fillRect(padX, y, contentW, 48)
      ctx.restore()

      ctx.textAlign = 'left'
      ctx.fillStyle = '#ffffff'
      ctx.font = '800 16px Inter, sans-serif'
      ctx.fillText('✦  VISTA DE REFERENCIA · CÓMO SE VERÍA LA PIEZA ARMADA', padX + 22, y + 30)
      ctx.textAlign = 'right'
      ctx.fillStyle = '#fbbf24'
      ctx.fillText('ENSAMBLE FINAL', padX + contentW - 22, y + 30)

      let curBlockY = y + 62
      if (assembledImg) {
        drawRoundedRect(ctx, padX + 20, curBlockY, contentW - 40, imgAreaH - 14, 12)
        ctx.fillStyle = '#ffffff'
        ctx.fill()
        ctx.strokeStyle = '#e2e8f0'
        ctx.stroke()
        drawImageContain(ctx, assembledImg, padX + 30, curBlockY + 10, contentW - 60, imgAreaH - 34)
        curBlockY += imgAreaH
      }

      if (assembledNotesLines.length > 0) {
        ctx.textAlign = 'left'
        ctx.fillStyle = '#334155'
        ctx.font = '600 18px Inter, sans-serif'
        assembledNotesLines.forEach((ln, li) => {
          ctx.fillText(ln, padX + 24, curBlockY + 20 + li * 26)
        })
      }

      y += blockH + 24
    }
  } else {
  // 3. ENCABEZADO DE PARTIDAS
  {
    const { ctx } = current
    drawRoundedRect(ctx, padX, y, contentW, 46, 10)
    ctx.fillStyle = '#f1f5f9'
    ctx.fill()

    ctx.fillStyle = '#475569'
    ctx.font = '800 17px Inter, sans-serif'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText('CONCEPTO Y ESPECIFICACIONES DE GRABADO', padX + 20, y + 23)
    ctx.textAlign = 'right'
    ctx.fillText('DESGLOSE E IMPORTE (MXN)', padX + contentW - 20, y + 23)
    ctx.textBaseline = 'alphabetic'
    y += 64
  }

  // 4. TARJETAS DE PARTIDAS
  for (let idx = 0; idx < order.items.length; idx++) {
    const item = order.items[idx]
    const assets = itemAssets[idx]
    const calc = calculateItemTotals(item)
    const meta = getItemBreakdownLabels(item)
    const fontMeta = getEngravingFontMeta(item.engravingFont)
    const cleanDesign = formatCleanDesignName(item.engravingDesignName)

    const hasProposal = Boolean(assets.proposalImg)
    const proposalH = hasProposal ? 360 : 0
    const notesH = item.engravingNotes ? 54 : 0
    const is3dPrint = item.itemKind === 'impresion-3d'
    const specH = item.hasLaserEngraving
      ? 196 + notesH + proposalH
      : is3dPrint
        ? 110 + (item.engravingText ? 26 : 0) + (item.engravingNotes ? 26 : 0)
        : 56
    const cardH = 148 + specH

    ensureSpace(cardH + 20)
    const { ctx } = current

    // Contenedor tarjeta
    drawRoundedRect(ctx, padX, y, contentW, cardH, 18)
    ctx.fillStyle = '#ffffff'
    ctx.fill()
    ctx.strokeStyle = '#cbd5e1'
    ctx.lineWidth = 2
    ctx.stroke()

    // Miniatura termo
    drawRoundedRect(ctx, padX + 22, y + 22, 104, 104, 14)
    ctx.fillStyle = '#f3f0ec'
    ctx.fill()
    drawImageContain(ctx, assets.tumblerImg, padX + 30, y + 30, 88, 88)

    // Número + Nombre termo
    ctx.textAlign = 'left'
    ctx.fillStyle = '#0f172a'
    ctx.font = '800 26px "Plus Jakarta Sans", Inter, sans-serif'
    ctx.fillText(`${idx + 1}. ${item.tumblerName}`, padX + 146, y + 58)

    let colorTextX = padX + 146
    if (item.itemKind !== 'impresion-3d' && item.tumblerColor) {
      ctx.save()
      ctx.beginPath()
      ctx.arc(padX + 156, y + 85, 8, 0, Math.PI * 2)
      ctx.fillStyle = item.tumblerColorHex || '#181a1f'
      ctx.fill()
      ctx.strokeStyle = '#94a3b8'
      ctx.lineWidth = 1.6
      ctx.stroke()
      ctx.restore()
      colorTextX = padX + 172
    }

    ctx.fillStyle = '#475569'
    ctx.font = '600 20px Inter, sans-serif'
    ctx.fillText(
      `Color: ${item.tumblerColor} · Cantidad: ${formatUnits(calc.quantity)}`,
      colorTextX,
      y + 92,
    )

    // Total partida + desglose derecha
    ctx.textAlign = 'right'
    ctx.fillStyle = '#0f172a'
    ctx.font = '800 32px "Plus Jakarta Sans", Inter, sans-serif'
    ctx.fillText(formatMXN(calc.lineSubtotal), padX + contentW - 26, y + 60)

    const breakdownStr = `${meta.baseLabel}: ${formatMXN(calc.unitTumblerPrice)}${
      item.hasLaserEngraving && calc.unitEngravingPrice > 0
        ? ` + ${meta.extraLabel}: ${formatMXN(calc.unitEngravingPrice)}`
        : ''
    }${calc.quantity > 1 ? ' (c/u)' : ''}`

    ctx.fillStyle = '#64748b'
    ctx.font = '600 18px Inter, sans-serif'
    ctx.fillText(breakdownStr, padX + contentW - 26, y + 92)

    // Separador interno
    const specY = y + 146
    ctx.fillStyle = '#f8fafc'
    ctx.fillRect(padX + 2, specY, contentW - 4, specH - 2)
    ctx.strokeStyle = '#e2e8f0'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(padX, specY)
    ctx.lineTo(padX + contentW, specY)
    ctx.stroke()

    if (item.hasLaserEngraving) {
      // Encabezado grabado
      ctx.textAlign = 'left'
      ctx.fillStyle = '#0f172a'
      ctx.font = '800 21px Inter, sans-serif'
      ctx.fillText(`✦  ${meta.specTitle}`, padX + 26, specY + 38)

      const posLabel = getEngravingPositionLabel(item.engravingPosition).toUpperCase()
      ctx.textAlign = 'right'
      ctx.fillStyle = '#475569'
      ctx.font = '700 16px Inter, sans-serif'
      ctx.fillText(
        `${posLabel}${meta.cleanDimensions ? ` · ${meta.cleanDimensions}` : ''}`,
        padX + contentW - 26,
        specY + 38,
      )

      // 2 subtarjetas: Diseño | Texto personalizado
      const innerY = specY + 58
      const innerW = contentW - 52
      const gap = 22
      const boxCount = (meta.hasDesign ? 1 : 0) + (meta.hasText ? 1 : 0)
      const subW = boxCount === 2 ? (innerW - gap) / 2 : innerW
      const subH = 114
      let curX = padX + 26

      if (meta.hasDesign) {
        drawRoundedRect(ctx, curX, innerY, subW, subH, 12)
        ctx.fillStyle = '#ffffff'
        ctx.fill()
        ctx.strokeStyle = '#e2e8f0'
        ctx.lineWidth = 2
        ctx.stroke()

        let textX = curX + 20
        if (assets.designImg) {
          drawRoundedRect(ctx, curX + 16, innerY + 16, 82, 82, 10)
          ctx.fillStyle = '#f8fafc'
          ctx.fill()
          ctx.strokeStyle = '#e2e8f0'
          ctx.stroke()
          drawImageContain(ctx, assets.designImg, curX + 22, innerY + 22, 70, 70)
          textX = curX + 114
        }

        ctx.textAlign = 'left'
        ctx.fillStyle = '#94a3b8'
        ctx.font = '700 15px Inter, sans-serif'
        ctx.fillText(meta.is360 ? 'DISEÑO 360°' : 'DISEÑO / REFERENCIA', textX, innerY + 34)

        ctx.fillStyle = '#0f172a'
        ctx.font = '800 25px "Plus Jakarta Sans", Inter, sans-serif'
        ctx.fillText((cleanDesign || 'Diseño personalizado').slice(0, 26), textX, innerY + 68)

        ctx.fillStyle = '#64748b'
        ctx.font = '500 17px Inter, sans-serif'
        ctx.fillText('Acabado acero inoxidable color plata', textX, innerY + 94)

        curX += subW + gap
      }

      if (meta.hasText) {
        drawRoundedRect(ctx, curX, innerY, subW, subH, 12)
        ctx.fillStyle = '#ffffff'
        ctx.fill()
        ctx.strokeStyle = '#e2e8f0'
        ctx.lineWidth = 2
        ctx.stroke()

        ctx.textAlign = 'left'
        ctx.fillStyle = '#94a3b8'
        ctx.font = '700 15px Inter, sans-serif'
        ctx.fillText('TEXTO PERSONALIZADO', curX + 20, innerY + 34)

        if (calc.unitEngravingPrice > 0) {
          const pillW = 104
          drawRoundedRect(ctx, curX + subW - pillW - 16, innerY + 14, pillW, 30, 15)
          ctx.fillStyle = '#0f172a'
          ctx.fill()
          ctx.textAlign = 'center'
          ctx.fillStyle = '#fde68a'
          ctx.font = '700 16px "JetBrains Mono", monospace'
          ctx.fillText(`+${formatMXN(calc.unitEngravingPrice)}`, curX + subW - pillW / 2 - 16, innerY + 34)
        }

        ctx.textAlign = 'left'
        ctx.fillStyle = '#0f172a'
        ctx.font = '800 27px "Plus Jakarta Sans", Inter, sans-serif'
        ctx.fillText(`“${item.engravingText}”`, curX + 20, innerY + 70)

        ctx.fillStyle = '#64748b'
        ctx.font = '500 17px Inter, sans-serif'
        ctx.fillText(`Tipografía: ${fontMeta.label}`, curX + 20, innerY + 96)
      }

      let afterSubY = innerY + subH + 16
      if (item.engravingNotes) {
        ctx.textAlign = 'left'
        ctx.fillStyle = '#475569'
        ctx.font = '500 17px Inter, sans-serif'
        ctx.fillText(`Indicaciones: ${item.engravingNotes.slice(0, 92)}`, padX + 26, afterSubY + 18)
        afterSubY += 46
      }

      if (hasProposal) {
        const propW = contentW - 52
        drawRoundedRect(ctx, padX + 26, afterSubY, propW, 336, 14)
        ctx.fillStyle = '#ddd7cf'
        ctx.fill()
        ctx.strokeStyle = '#cbd5e1'
        ctx.stroke()

        // Barra título propuesta 360°
        ctx.fillStyle = '#0f172a'
        ctx.fillRect(padX + 26, afterSubY, propW, 38)
        ctx.fillStyle = '#ffffff'
        ctx.font = '700 15px Inter, sans-serif'
        ctx.textAlign = 'left'
        ctx.fillText('PROPUESTA VISUAL 360° (FRENTE · IZQUIERDA · REVERSO · DERECHA)', padX + 42, afterSubY + 24)
        ctx.fillStyle = '#fbbf24'
        ctx.textAlign = 'right'
        ctx.fillText('ACERO INOXIDABLE PLATA', padX + 26 + propW - 16, afterSubY + 24)

        drawImageContain(ctx, assets.proposalImg, padX + 34, afterSubY + 44, propW - 16, 284)
      }
    } else if (is3dPrint) {
      ctx.textAlign = 'left'
      ctx.fillStyle = '#0f172a'
      ctx.font = '800 20px Inter, sans-serif'
      ctx.fillText(`✦  ${meta.specTitle}`, padX + 26, specY + 38)

      let cur3dY = specY + 70
      if (item.engravingDesignName) {
        ctx.fillStyle = '#475569'
        ctx.font = '600 18px Inter, sans-serif'
        ctx.fillText(item.engravingDesignName.slice(0, 92), padX + 26, cur3dY)
        cur3dY += 28
      }
      if (item.engravingText) {
        ctx.fillStyle = '#0f172a'
        ctx.font = '700 18px Inter, sans-serif'
        ctx.fillText(`Texto / Enlace: ${item.engravingText.slice(0, 76)}`, padX + 26, cur3dY)
        cur3dY += 28
      }
      if (item.engravingNotes) {
        ctx.fillStyle = '#64748b'
        ctx.font = '500 17px Inter, sans-serif'
        ctx.fillText(`Detalles: ${item.engravingNotes.slice(0, 88)}`, padX + 26, cur3dY)
      }
    } else {
      ctx.textAlign = 'left'
      ctx.fillStyle = '#64748b'
      ctx.font = '500 19px Inter, sans-serif'
      ctx.fillText('Sin grabado láser — termo liso sin personalización.', padX + 26, specY + 34)
    }

    y += cardH + 24
  }
  }

  // 5. BLOQUE FINANCIERO + DATOS BANCARIOS SPEI + PUENTE BANCARIO (QR)
  const hasBank =
    includeBankDetails &&
    Boolean(business?.bankClabe || business?.bankHolder || business?.bankName)
  const bankBridgeUrl =
    hasBank && isBankBridgeEnabled(business)
      ? buildBankBridgeUrl({ order, client, business })
      : ''
  const effectiveCardUrl = getEffectiveCardPaymentUrl(order, business)
  const mpAutoEnabled = isMercadoPagoRuntimeEnabled()
  const hasCardPayment = Boolean(effectiveCardUrl || mpAutoEnabled)
  const leftW = Math.round(contentW * 0.57)
  const gap = 28
  const rightX = padX + leftW + gap
  const rightW = contentW - leftW - gap

  // Precalcular líneas y altura exacta de Observaciones + Términos y Condiciones (igual que en vista previa)
  current.ctx.font = '600 17px Inter, sans-serif'
  const obsLines = order.generalNotes
    ? wrapTextLines(current.ctx, String(order.generalNotes).trim(), leftW - 44)
    : []
  current.ctx.font = '500 17px Inter, sans-serif'
  const termBullets = [
    termsNote,
    `Comparte tu comprobante de transferencia indicando el folio ${order.folio}.`,
    `Vigencia de esta cotización: ${validityDays} días naturales.`,
  ].filter(Boolean)
  const wrappedBullets = termBullets.map((bullet) =>
    wrapTextLines(current.ctx, bullet, leftW - 64),
  )
  const totalBulletLines = wrappedBullets.reduce((acc, lines) => acc + lines.length, 0)

  const obsSectionH = obsLines.length > 0 ? 32 + obsLines.length * 25 + 18 : 0
  const termsSectionH = totalBulletLines > 0 ? 32 + totalBulletLines * 25 + (wrappedBullets.length - 1) * 6 : 0
  const condH = 28 + obsSectionH + termsSectionH + 16
  const bankH = hasBank ? (bankBridgeUrl ? 316 : 254) : 0
  const leftTotalH = (hasBank ? bankH + 18 : 0) + condH
  const bottomBlockH = Math.max(leftTotalH, 420)
  ensureSpace(bottomBlockH + 128)

  {
    const { ctx } = current
    let leftY = y

    if (hasBank) {
      drawRoundedRect(ctx, padX, leftY, leftW, bankH, 16)
      ctx.fillStyle = '#ffffff'
      ctx.fill()
      ctx.strokeStyle = '#cbd5e1'
      ctx.lineWidth = 2
      ctx.stroke()

      // Barra oscura Formas de Pago (limpia, 1 sola línea sin botones repetidos)
      ctx.save()
      drawRoundedRect(ctx, padX, leftY, leftW, bankH, 16)
      ctx.clip()
      ctx.fillStyle = '#090d16'
      ctx.fillRect(padX, leftY, leftW, 50)
      ctx.restore()

      ctx.textAlign = 'left'
      ctx.fillStyle = '#fbbf24'
      ctx.font = '800 16px Inter, sans-serif'
      ctx.fillText('FORMAS DE PAGO', padX + 20, leftY + 31)

      ctx.textAlign = 'right'
      ctx.fillStyle = '#cbd5e1'
      ctx.font = '600 13px Inter, sans-serif'
      ctx.fillText(
        bankBridgeUrl
          ? 'SPEI (Sin comisión) · Mercado Pago (Con comisión)'
          : 'Transferencia Bancaria SPEI',
        padX + leftW - 20,
        leftY + 31,
      )

      const hasQr = Boolean(bankBridgeUrl)
      const bridgeLink = bankBridgeUrl || buildCopyClabeLinkUrl(business, order)
      const splitX = hasQr ? padX + Math.round(leftW * 0.61) : padX + leftW
      const infoAreaW = splitX - (padX + 20) - 18

      // --- COLUMNA IZQUIERDA: OPCIÓN 1 · TRANSFERENCIA SPEI (SIN COMISIÓN) ---
      drawSpeiLogoOnCanvas(ctx, padX + 20, leftY + 60, 88, 28)

      ctx.textAlign = 'left'
      ctx.fillStyle = '#475569'
      ctx.font = '800 11px Inter, sans-serif'
      ctx.fillText('OPCIÓN 1', padX + 116, leftY + 78)

      // Pill verde "SIN COMISIÓN"
      const freePillW = 108
      drawRoundedRect(ctx, padX + 20 + infoAreaW - freePillW, leftY + 62, freePillW, 24, 12)
      ctx.fillStyle = '#ecfdf5'
      ctx.fill()
      ctx.strokeStyle = '#a7f3d0'
      ctx.lineWidth = 1.4
      ctx.stroke()
      ctx.textAlign = 'center'
      ctx.fillStyle = '#047857'
      ctx.font = '800 11px Inter, sans-serif'
      ctx.fillText('SIN COMISIÓN', padX + 20 + infoAreaW - freePillW / 2, leftY + 78)

      ctx.textAlign = 'left'
      ctx.fillStyle = '#94a3b8'
      ctx.font = '700 13px Inter, sans-serif'
      ctx.fillText('TITULAR DE LA CUENTA', padX + 20, leftY + 114)
      ctx.fillStyle = '#0f172a'
      ctx.font = '800 19px Inter, sans-serif'
      ctx.fillText((business.bankHolder || '').slice(0, hasQr ? 29 : 44), padX + 20, leftY + 138)
      addSelectableText(business.bankHolder, padX + 20, leftY + 138, 18)

      ctx.fillStyle = '#94a3b8'
      ctx.font = '700 13px Inter, sans-serif'
      ctx.fillText('CLABE INTERBANCARIA (18 DÍGITOS)', padX + 20, leftY + 168)

      const cleanClabeDigits = String(business.bankClabe || '').replace(/\s+/g, '')
      drawRoundedRect(ctx, padX + 20, leftY + 178, infoAreaW, 42, 10)
      ctx.fillStyle = '#f8fafc'
      ctx.fill()
      ctx.strokeStyle = '#cbd5e1'
      ctx.stroke()
      ctx.fillStyle = '#0f172a'
      ctx.font = hasQr ? '800 20px "JetBrains Mono", monospace' : '800 24px "JetBrains Mono", monospace'
      ctx.fillText(cleanClabeDigits, padX + 32, leftY + 206)
      addSelectableText(cleanClabeDigits, padX + 32, leftY + 206, hasQr ? 20 : 24)

      // Logo Scotiabank + nombre banco
      drawScotiabankMarkOnCanvas(ctx, padX + 32, leftY + 250, 11.5)

      ctx.textAlign = 'left'
      ctx.fillStyle = /scotia/i.test(business.bankName || 'Scotiabank') ? '#c8102e' : '#0f172a'
      ctx.font = '800 18px "Plus Jakarta Sans", Inter, sans-serif'
      ctx.fillText(business.bankName || 'Scotiabank', padX + 50, leftY + 256)
      addSelectableText(business.bankName || 'Scotiabank', padX + 50, leftY + 256, 17)

      ctx.textAlign = 'right'
      ctx.fillStyle = '#64748b'
      ctx.font = '700 15px Inter, sans-serif'
      ctx.fillText(`Ref: ${order.folio}`, padX + 20 + infoAreaW, leftY + 256)
      addSelectableText(order.folio, padX + 20 + infoAreaW - 110, leftY + 256, 15)

      ctx.textAlign = 'left'
      ctx.fillStyle = '#64748b'
      ctx.font = '500 13px Inter, sans-serif'
      ctx.fillText('Transferencia directa sin cargos extra.', padX + 20, leftY + 292)

      // --- COLUMNA DERECHA: OPCIÓN 2 · MERCADO PAGO (LOGOS + QR + CON COMISIÓN) ---
      if (hasQr) {
        const rightColW = padX + leftW - splitX
        const rightCenterX = splitX + rightColW / 2

        // Fondo suave columna derecha + divisor vertical
        ctx.save()
        drawRoundedRect(ctx, padX, leftY, leftW, bankH, 16)
        ctx.clip()
        ctx.fillStyle = '#f8fafc'
        ctx.fillRect(splitX, leftY + 50, rightColW, bankH - 50)
        ctx.restore()

        ctx.strokeStyle = '#e2e8f0'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(splitX, leftY + 50)
        ctx.lineTo(splitX, leftY + bankH)
        ctx.stroke()

        // Logo oficial Mercado Pago centrado
        drawMercadoPagoLogoOnCanvas(ctx, rightCenterX, leftY + 58, 28)

        // Pill ámbar "CON COMISIÓN MP (+4% APROX.)"
        const feePillW = rightColW - 24
        drawRoundedRect(ctx, splitX + 12, leftY + 93, feePillW, 22, 11)
        ctx.fillStyle = '#fffbeb'
        ctx.fill()
        ctx.strokeStyle = '#fcd34d'
        ctx.lineWidth = 1.4
        ctx.stroke()
        ctx.textAlign = 'center'
        ctx.fillStyle = '#92400e'
        ctx.font = '800 10.5px Inter, sans-serif'
        ctx.fillText('CON COMISIÓN MP (+4% APROX.)', rightCenterX, leftY + 108)

        // Marco blanco + QR nítido
        const qrFrameSize = 122
        const qrFrameX = rightCenterX - qrFrameSize / 2
        const qrFrameY = leftY + 122
        drawRoundedRect(ctx, qrFrameX, qrFrameY, qrFrameSize, qrFrameSize, 10)
        ctx.fillStyle = '#ffffff'
        ctx.fill()
        ctx.strokeStyle = '#cbd5e1'
        ctx.lineWidth = 1.5
        ctx.stroke()
        drawQrCodeOnCanvas(ctx, bankBridgeUrl, qrFrameX + 6, qrFrameY + 6, qrFrameSize - 12)

        // Logos VISA · Mastercard · OXXO
        drawPaymentMethodBadgesOnCanvas(ctx, rightCenterX, leftY + 251)

        // Botón azul clicable "ESCANEA O TOCA PARA PAGAR ↗"
        const mpBtnW = rightColW - 24
        const mpBtnH = 26
        const mpBtnX = splitX + 12
        const mpBtnY = leftY + 280
        drawRoundedRect(ctx, mpBtnX, mpBtnY, mpBtnW, mpBtnH, 8)
        ctx.fillStyle = '#009ee3'
        ctx.fill()
        ctx.textAlign = 'center'
        ctx.fillStyle = '#ffffff'
        ctx.font = '800 11px Inter, sans-serif'
        ctx.fillText('ESCANEA O TOCA PARA PAGAR ↗', rightCenterX, mpBtnY + 17)

        // Toda la columna derecha de Mercado Pago es clicable en el PDF
        addClickableLink(splitX + 8, leftY + 56, rightColW - 16, bankH - 64, bridgeLink)
      }

      leftY += bankH + 18
    }

    // Observaciones del pedido + Términos y condiciones (idéntico a la vista previa)
    drawRoundedRect(ctx, padX, leftY, leftW, condH, 14)
    ctx.fillStyle = '#f8fafc'
    ctx.fill()
    ctx.strokeStyle = '#e2e8f0'
    ctx.lineWidth = 2
    ctx.stroke()

    let boxCursorY = leftY + 30
    ctx.textAlign = 'left'

    if (obsLines.length > 0) {
      ctx.fillStyle = '#64748b'
      ctx.font = '800 15px Inter, sans-serif'
      ctx.fillText('OBSERVACIONES DEL PEDIDO', padX + 22, boxCursorY)
      boxCursorY += 28

      ctx.fillStyle = '#0f172a'
      ctx.font = '600 17px Inter, sans-serif'
      obsLines.forEach((line) => {
        ctx.fillText(line, padX + 22, boxCursorY)
        boxCursorY += 25
      })
      boxCursorY += 16
    }

    if (wrappedBullets.length > 0) {
      ctx.fillStyle = '#64748b'
      ctx.font = '800 15px Inter, sans-serif'
      ctx.fillText('TÉRMINOS Y CONDICIONES', padX + 22, boxCursorY)
      boxCursorY += 28

      ctx.fillStyle = '#475569'
      ctx.font = '500 17px Inter, sans-serif'
      wrappedBullets.forEach((lines) => {
        lines.forEach((line, li) => {
          if (li === 0) {
            ctx.fillStyle = '#334155'
            ctx.fillText('•', padX + 24, boxCursorY)
            ctx.fillStyle = '#475569'
          }
          ctx.fillText(line, padX + 42, boxCursorY)
          boxCursorY += 25
        })
        boxCursorY += 6
      })
    }

    // Columna derecha: Resumen Financiero
    const summaryLabels = getSummaryRowLabels(order.items)
    const rows = []
    if (breakdownOrder) {
      rows.push({
        label: `Piezas (${formatUnits(order.totals.piecesUnits || 0)})`,
        val: formatMXN(order.totals.piecesSubtotal || 0),
        color: '#0f172a',
      })
      if (order.totals.accessoriesSubtotal > 0 || breakdownAccessories.length > 0) {
        rows.push({
          label: `Accesorios (${formatUnits(order.totals.accessoriesUnits || 0)})`,
          val: formatMXN(order.totals.accessoriesSubtotal || 0),
          color: '#0f172a',
        })
      }
      if ((order.totals.assemblyCost || 0) > 0) {
        rows.push({
          label: (projectMeta.assemblyLabel || 'Armado / Ensamble').slice(0, 24),
          val: formatMXN(order.totals.assemblyCost),
          color: '#0f172a',
        })
      }
    } else {
      rows.push({
        label: `${summaryLabels.baseRowLabel} (${formatUnits(order.totals.totalUnits)})`,
        val: formatMXN(order.totals.tumblersSubtotal),
        color: '#0f172a',
      })
      if (order.totals.engravingSubtotal > 0) {
        rows.push({
          label: `${summaryLabels.extraRowLabel} (${formatUnits(order.totals.engravedUnits)})`,
          val: formatMXN(order.totals.engravingSubtotal),
          color: '#0f172a',
        })
      }
    }
    if (order.totals.discountAmount > 0) {
      rows.push({
        label: `Descuento (${order.totals.combinedDiscountPercent}%)`,
        val: `-${formatMXN(order.totals.discountAmount)}`,
        color: '#047857',
      })
    }
    if (order.includeIva) {
      rows.push({
        label: 'IVA (16%)',
        val: formatMXN(order.totals.ivaAmount),
        color: '#0f172a',
      })
    }

    const topRowsH = 58 + rows.length * 38
    const totalBandH = 74
    const depositBoxH = 96
    const rightCardH = topRowsH + totalBandH + depositBoxH

    drawRoundedRect(ctx, rightX, y, rightW, rightCardH, 16)
    ctx.fillStyle = '#ffffff'
    ctx.fill()
    ctx.strokeStyle = '#cbd5e1'
    ctx.lineWidth = 2
    ctx.stroke()

    ctx.textAlign = 'left'
    ctx.fillStyle = '#94a3b8'
    ctx.font = '800 15px Inter, sans-serif'
    ctx.fillText(
      breakdownOrder ? 'DESGLOSE FINANCIERO Y PRECIO NETO' : 'RESUMEN DE IMPORTES',
      rightX + 22,
      y + 32,
    )

    rows.forEach((r, i) => {
      const ry = y + 72 + i * 38
      ctx.textAlign = 'left'
      ctx.fillStyle = '#475569'
      ctx.font = '500 20px Inter, sans-serif'
      ctx.fillText(r.label, rightX + 22, ry)

      ctx.textAlign = 'right'
      ctx.fillStyle = r.color
      ctx.font = '700 21px "JetBrains Mono", monospace'
      ctx.fillText(r.val, rightX + rightW - 22, ry)
    })

    // Franja TOTAL MXN
    const bandY = y + topRowsH
    ctx.fillStyle = '#090d16'
    ctx.fillRect(rightX + 1, bandY, rightW - 2, totalBandH)
    ctx.textAlign = 'left'
    ctx.fillStyle = '#fbbf24'
    ctx.font = '800 18px Inter, sans-serif'
    ctx.fillText(breakdownOrder ? 'PRECIO NETO MXN' : 'TOTAL MXN', rightX + 22, bandY + 45)
    ctx.textAlign = 'right'
    ctx.fillStyle = '#ffffff'
    ctx.font = '800 36px "Plus Jakarta Sans", Inter, sans-serif'
    ctx.fillText(formatMXN(order.totals.total), rightX + rightW - 22, bandY + 48)

    // Anticipo y saldo
    const depY = bandY + totalBandH
    const hasRecordedDeposit = (order.totals.depositAmount || 0) > 0
    const customRequested = Math.max(
      0,
      Number(order?.requestedDeposit ?? order?.totals?.requestedDeposit ?? 0),
    )
    const hasCustomAdvance = !hasRecordedDeposit && customRequested > 0
    const suggestedDeposit = hasRecordedDeposit
      ? order.totals.depositAmount
      : hasCustomAdvance
        ? Math.min(order.totals.total, customRequested)
        : Math.round((order.totals.total * (Number(business?.defaultDepositPercent) || 50)) / 100)
    const remainingDisplay = hasRecordedDeposit
      ? order.totals.balanceDue
      : hasCustomAdvance
        ? Math.max(0, Math.round((order.totals.total - suggestedDeposit) * 100) / 100)
        : order.totals.balanceDue
    const isPaidOff = (order.totals.balanceDue || 0) <= 0

    ctx.textAlign = 'left'
    ctx.fillStyle = '#475569'
    ctx.font = '600 18px Inter, sans-serif'
    ctx.fillText(
      hasRecordedDeposit
        ? 'Anticipo registrado'
        : hasCustomAdvance
          ? 'Adelanto solicitado'
          : `Anticipo sugerido (${business?.defaultDepositPercent || 50}%)`,
      rightX + 22,
      depY + 34,
    )
    ctx.textAlign = 'right'
    ctx.fillStyle = '#0f172a'
    ctx.font = '700 20px "JetBrains Mono", monospace'
    ctx.fillText(formatMXN(suggestedDeposit), rightX + rightW - 22, depY + 34)

    ctx.strokeStyle = '#e2e8f0'
    ctx.beginPath()
    ctx.moveTo(rightX + 22, depY + 52)
    ctx.lineTo(rightX + rightW - 22, depY + 52)
    ctx.stroke()

    ctx.textAlign = 'left'
    ctx.fillStyle = '#334155'
    ctx.font = '800 19px Inter, sans-serif'
    ctx.fillText(hasCustomAdvance ? 'Resto al entregar' : 'Saldo al entregar', rightX + 22, depY + 80)
    ctx.textAlign = 'right'
    ctx.fillStyle = isPaidOff ? '#047857' : '#b45309'
    ctx.font = '800 22px "JetBrains Mono", monospace'
    ctx.fillText(
      isPaidOff ? 'Liquidado ($0.00)' : formatMXN(remainingDisplay),
      rightX + rightW - 22,
      depY + 80,
    )

    y = Math.max(leftY + condH, y + rightCardH) + 26
  }

  // 6. ATENCIÓN Y COTIZACIÓN REALIZADA POR ING. JUAN PABLO BARAJAS
  ensureSpace(108)
  {
    const { ctx } = current
    const barH = 92
    drawRoundedRect(ctx, padX, y, contentW, barH, 16)
    ctx.fillStyle = '#f8fafc'
    ctx.fill()
    ctx.strokeStyle = '#cbd5e1'
    ctx.lineWidth = 2
    ctx.stroke()

    ctx.textAlign = 'left'
    ctx.fillStyle = '#64748b'
    ctx.font = '700 16px Inter, sans-serif'
    ctx.fillText('ATENCIÓN Y COTIZACIÓN REALIZADA POR', padX + 26, y + 36)

    ctx.fillStyle = '#0f172a'
    ctx.font = '800 25px "Plus Jakarta Sans", Inter, sans-serif'
    ctx.fillText(business?.preparedBy || 'Ing. Juan Pablo Barajas', padX + 26, y + 70)

    ctx.textAlign = 'right'
    ctx.fillStyle = '#334155'
    ctx.font = '800 20px Inter, sans-serif'
    ctx.fillText(business?.name || 'Ingeniebros 3D', padX + contentW - 26, y + 40)

    ctx.fillStyle = '#64748b'
    ctx.font = '500 17px Inter, sans-serif'
    ctx.fillText(
      `Documento emitido electrónicamente · Folio ${order.folio}`,
      padX + contentW - 26,
      y + 68,
    )
  }

  // Dibujar pie de página en todas las páginas
  pages.forEach((p, idx) => {
    drawPageFooter(p.ctx, business, order, idx + 1, pages.length)
  })

  const pdfBytes = buildPdfBytesFromPages(pages)
  const filename = buildQuotePdfFilename(order, client, business)
  return new File([pdfBytes], filename, { type: 'application/pdf' })
}

export function triggerFileDownload(file) {
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.setTimeout(() => URL.revokeObjectURL(url), 4000)
}

/**
 * Envía la cotización en PDF por WhatsApp con el mensaje corto y amable:
 * - En celular (iOS/Android con Web Share API): abre el menú nativo con el PDF ya adjunto + mensaje.
 * - En computadora: descarga automáticamente el PDF listo para soltar y abre WhatsApp directo al cliente con el mensaje corto.
 */
export async function shareQuotePdfViaWhatsApp({
  order,
  client,
  business,
  includeBankDetails = true,
}) {
  const pdfFile = await generateQuotePdfFile({
    order,
    client,
    business,
    includeBankDetails,
  })
  const shortMessage = buildWhatsAppQuoteText(order, client, business)

  // 1. En dispositivos móviles que soportan compartir archivos directamente (iPhone / Android)
  const isTouchMobile =
    typeof navigator !== 'undefined' &&
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '')

  if (
    isTouchMobile &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [pdfFile] })
  ) {
    try {
      await navigator.share({
        files: [pdfFile],
        title: `Cotización ${order.folio} — ${business?.name || 'Ingeniebros 3D'}`,
        text: shortMessage,
      })
      return { mode: 'native-share', filename: pdfFile.name }
    } catch (err) {
      if (err?.name === 'AbortError') {
        return { mode: 'cancelled', filename: pdfFile.name }
      }
    }
  }

  // 2. En escritorio (o si el navegador no soporta Web Share con archivos):
  // Descargar el PDF real automáticamente + abrir WhatsApp con el mensaje corto listo
  triggerFileDownload(pdfFile)

  try {
    await navigator.clipboard.writeText(shortMessage)
  } catch {
    // ignorar si no hay permiso de portapapeles
  }

  const waUrl = buildWhatsAppDirectUrl(client?.phone, shortMessage)
  if (waUrl) {
    window.open(waUrl, '_blank', 'noopener,noreferrer')
    return { mode: 'desktop-wa-download', filename: pdfFile.name }
  }

  // Si el cliente no tiene teléfono guardado, abrir WhatsApp genérico con el mensaje prellenado
  window.open(
    `https://wa.me/?text=${encodeURIComponent(shortMessage)}`,
    '_blank',
    'noopener,noreferrer',
  )
  return { mode: 'desktop-wa-generic', filename: pdfFile.name }
}
