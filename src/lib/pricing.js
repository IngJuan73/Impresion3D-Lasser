import { getEngravingPositionLabel } from '../data/catalog'

const mxnFormatter = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'MXN',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function formatMXN(value) {
  const numeric = Number(value)
  return mxnFormatter.format(Number.isFinite(numeric) ? numeric : 0)
}

/**
 * Limpia nombres de archivo técnicos (ej. "12_Harry_Potter.png" -> "Harry Potter")
 * para que las cotizaciones, carpetas y WhatsApp se vean elegantes y legibles.
 */
export function formatCleanDesignName(rawName) {
  const text = String(rawName || '').trim()
  if (!text) return ''

  const looksLikeFilename =
    /\.(png|jpe?g|webp|svg|gif|bmp|tiff?|pdf|ai|eps|cdr|dxf)$/i.test(text) ||
    /^\d+[_-]/.test(text) ||
    /_/.test(text)

  if (!looksLikeFilename) return text

  // 1. Quitar extensión de archivo
  let cleaned = text.replace(/\.(png|jpe?g|webp|svg|gif|bmp|tiff?|pdf|ai|eps|cdr|dxf)$/i, '')
  // 2. Quitar prefijos numéricos de catálogo o prefijos genéricos (ej. "12_", "003-", "IMG_04_")
  cleaned = cleaned.replace(/^(?:img|image|foto|diseno|diseño|archivo)?[\s._-]*\d+[\s._-]+/i, '')
  cleaned = cleaned.replace(/^\d+[\s._-]+/, '')
  // 3. Reemplazar guiones bajos y guiones por espacios limpios
  cleaned = cleaned.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim()

  if (!cleaned) return text

  // 4. Si todo está en minúsculas, capitalizar primera letra de cada palabra
  if (cleaned === cleaned.toLowerCase()) {
    cleaned = cleaned.replace(/\b\w/g, (ch) => ch.toUpperCase())
  }

  return cleaned
}

export function getVolumeDiscountPercent(totalUnits, volumeTiers = []) {
  const units = Number(totalUnits) || 0
  const sorted = [...volumeTiers].sort((a, b) => b.minQty - a.minQty)
  const matched = sorted.find((tier) => units >= Number(tier.minQty))
  return matched ? Number(matched.percent) || 0 : 0
}

export function calculateItemTotals(item) {
  const quantity = Math.max(1, Number(item.quantity) || 1)
  const unitTumblerPrice = Math.max(0, Number(item.unitTumblerPrice) || 0)
  const hasLaserEngraving = Boolean(item.hasLaserEngraving)
  const unitEngravingPrice = hasLaserEngraving ? Math.max(0, Number(item.unitEngravingPrice) || 0) : 0
  const unitTotal = unitTumblerPrice + unitEngravingPrice
  const lineSubtotal = unitTotal * quantity

  return {
    quantity,
    unitTumblerPrice,
    unitEngravingPrice,
    unitTotal,
    tumblersSubtotal: unitTumblerPrice * quantity,
    engravingSubtotal: unitEngravingPrice * quantity,
    lineSubtotal,
  }
}

export function calculateQuoteTotals({
  items = [],
  applyVolumeDiscount = true,
  volumeTiers = [],
  extraDiscountPercent = 0,
  includeIva = false,
  depositAmount = 0,
}) {
  let totalUnits = 0
  let engravedUnits = 0
  let tumblersSubtotal = 0
  let engravingSubtotal = 0

  for (const item of items) {
    const calc = calculateItemTotals(item)
    totalUnits += calc.quantity
    if (item.hasLaserEngraving) {
      engravedUnits += calc.quantity
    }
    tumblersSubtotal += calc.tumblersSubtotal
    engravingSubtotal += calc.engravingSubtotal
  }

  const subtotal = tumblersSubtotal + engravingSubtotal
  const autoVolumePercent = applyVolumeDiscount
    ? getVolumeDiscountPercent(totalUnits, volumeTiers)
    : 0
  const manualPercent = Math.min(100, Math.max(0, Number(extraDiscountPercent) || 0))
  const combinedDiscountPercent = Math.min(100, autoVolumePercent + manualPercent)
  const discountAmount = (subtotal * combinedDiscountPercent) / 100
  const taxableBase = Math.max(0, subtotal - discountAmount)
  const ivaAmount = includeIva ? taxableBase * 0.16 : 0
  const total = taxableBase + ivaAmount
  const safeDeposit = Math.min(total, Math.max(0, Number(depositAmount) || 0))
  const balanceDue = Math.max(0, total - safeDeposit)

  return {
    totalUnits,
    engravedUnits,
    tumblersSubtotal,
    engravingSubtotal,
    subtotal,
    autoVolumePercent,
    manualPercent,
    combinedDiscountPercent,
    discountAmount,
    taxableBase,
    ivaAmount,
    total,
    depositAmount: safeDeposit,
    balanceDue,
  }
}

export function generateOrderFolio(existingOrders = []) {
  const year = new Date().getFullYear()
  const prefix = `TL-${year}-`
  let maxNumber = 0

  for (const order of existingOrders) {
    if (typeof order.folio === 'string' && order.folio.startsWith(prefix)) {
      const parsed = Number.parseInt(order.folio.slice(prefix.length), 10)
      if (Number.isFinite(parsed) && parsed > maxNumber) {
        maxNumber = parsed
      }
    }
  }

  return `${prefix}${String(maxNumber + 1).padStart(3, '0')}`
}

export function getItemBreakdownLabels(item) {
  if (item?.itemKind === 'impresion-3d') {
    return {
      is360: false,
      is3dPrint: true,
      hasText: Boolean(item.engravingText?.trim()),
      hasDesign: Boolean(item.engravingDesignName?.trim()),
      baseLabel: 'Impresión 3D',
      extraLabel: 'Extra diseño / acabado',
      specTitle: item.engravingTypeLabel || 'Impresión 3D Personalizada',
      cleanDimensions: item.engravingDimensions || '',
    }
  }

  const is360 =
    item?.hasLaserEngraving &&
    (item.engravingPosition === 'envolvente-360' ||
      item.engravingTypeId === '360' ||
      item.engravingTypeId === '360-incluido' ||
      Boolean(item.proposal360Image))

  const hasText = Boolean(item?.hasLaserEngraving && item.engravingText?.trim())
  const hasDesign = Boolean(
    item?.hasLaserEngraving &&
      (item.engravingDesignName?.trim() || item.engravingDesignImage || item.proposal360Image),
  )

  const baseLabel = !item?.hasLaserEngraving
    ? 'Termo liso'
    : is360
      ? 'Termo grabado 360°'
      : 'Termo grabado láser'

  const extraLabel = hasText ? 'Extra texto grabado' : 'Extra grabado láser'

  let specTitle = 'Grabado Láser'
  if (is360 && hasText) {
    specTitle = 'Grabado 360° + Texto personalizado'
  } else if (is360) {
    specTitle = 'Grabado 360° envolvente'
  } else if (hasDesign && hasText) {
    specTitle = 'Diseño láser + Texto personalizado'
  } else if (hasDesign) {
    specTitle = 'Diseño / Logo grabado láser'
  } else if (hasText) {
    specTitle = 'Texto personalizado en láser'
  } else if (item?.engravingTypeLabel) {
    specTitle = item.engravingTypeLabel
  }

  // Evitar mostrar medida "5 x 8 cm" cuando la cobertura es 360° completa
  const rawDim = String(item?.engravingDimensions || '').trim()
  const cleanDimensions =
    is360 && (!rawDim || /^5\s*[x×]\s*8\s*cm$/i.test(rawDim) || /360/i.test(rawDim))
      ? ''
      : rawDim

  return {
    is360,
    hasText,
    hasDesign,
    baseLabel,
    extraLabel,
    specTitle,
    cleanDimensions,
  }
}

export function getSummaryRowLabels(items = []) {
  const hasAny3D = items.some((i) => i.itemKind === 'impresion-3d')
  const hasAnyTumbler = items.some((i) => i.itemKind !== 'impresion-3d')
  const hasAnyLaser = items.some((i) => i.hasLaserEngraving)
  const hasAny360 = items.some((i) => getItemBreakdownLabels(i).is360)
  const allTextExtras = items
    .filter((i) => i.hasLaserEngraving && Number(i.unitEngravingPrice) > 0)
    .every((i) => Boolean(i.engravingText?.trim()))

  let baseRowLabel = 'Artículos'
  if (hasAny3D && hasAnyTumbler) {
    baseRowLabel = 'Termos y Piezas 3D'
  } else if (hasAny3D) {
    baseRowLabel = 'Impresión 3D'
  } else if (!hasAnyLaser) {
    baseRowLabel = 'Termos'
  } else if (hasAny360) {
    baseRowLabel = 'Termo grabado 360°'
  } else {
    baseRowLabel = 'Termo grabado láser'
  }

  const extraRowLabel = allTextExtras ? 'Extra texto grabado' : 'Extra grabado láser'

  return { baseRowLabel, extraRowLabel }
}

export function buildWhatsAppQuoteText(order, client, business) {
  const firstName = String(client?.name || '')
    .trim()
    .split(/\s+/)[0]
  const brand = business?.name || 'Ingeniebros 3D'
  const advisor = business?.preparedBy || 'Ing. Juan Pablo Barajas'
  const total = order.totals?.total || 0
  const depositPct = Number(business?.defaultDepositPercent) || 50
  const depositVal =
    order.totals?.depositAmount > 0
      ? order.totals.depositAmount
      : Math.round((total * depositPct) / 100)

  const itemSummary = order.items
    .map((item) => {
      const qty = Math.max(1, Number(item.quantity) || 1)
      const shortModel = String(item.tumblerName || 'Termo').split('(')[0].trim()
      const colorPart =
        item.itemKind !== 'impresion-3d' && item.tumblerColor
          ? ` · Color: ${item.tumblerColor}`
          : ''
      const cleanDesign = formatCleanDesignName(item.engravingDesignName)
      const extras = [cleanDesign, item.engravingText ? `“${item.engravingText}”` : '']
        .filter(Boolean)
        .join(' + ')
      return `• ${qty}x ${shortModel}${colorPart}${extras ? ` (${extras})` : ''}`
    })
    .join('\n')

  const cleanClabe = String(business?.bankClabe || '').replace(/\s+/g, '')
  const lines = [
    firstName ? `Hola *${firstName}* 👋` : 'Hola 👋',
    '',
    `Te comparto en PDF tu cotización *${order.folio}* de *${brand}*:`,
    itemSummary,
    `• Total: *${formatMXN(total)}*${
      order.totals?.depositAmount > 0
        ? ` (Anticipo: *${formatMXN(depositVal)}*)`
        : ` (Anticipo ${depositPct}%: *${formatMXN(depositVal)}*)`
    }`,
    ...(business?.showBankDetailsInQuote !== false && cleanClabe
      ? [`• CLABE ${business?.bankName || 'Scotiabank'}: \`\`\`${cleanClabe}\`\`\``]
      : []),
    '',
    'En el PDF adjunto vienen los detalles completos y datos bancarios.',
    'Cualquier duda o ajuste, quedamos atentos 🙌',
    '',
    `— ${advisor} | *${brand}*`,
  ]

  return lines.join('\n')
}

export function buildWhatsAppDirectUrl(phone, text = '') {
  const digits = String(phone || '').replace(/\D/g, '')
  if (!digits) return ''
  // Si es número local mexicano de 10 dígitos, anteponer 52 automáticamente
  const normalized = digits.length === 10 ? `52${digits}` : digits
  const query = text ? `?text=${encodeURIComponent(text)}` : ''
  return `https://wa.me/${normalized}${query}`
}
