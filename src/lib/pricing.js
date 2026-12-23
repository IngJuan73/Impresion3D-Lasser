import { getEngravingPositionLabel } from '../data/catalog'
import { buildBankBridgeUrl, isBankBridgeEnabled } from './bankBridge'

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

export function isBreakdownOrder(order) {
  if (!order) return false
  if (order.sectionId === 'impresion-3d' || order.sectionId === 'desglose-piezas') {
    return true
  }
  return (
    Array.isArray(order.items) &&
    order.items.some(
      (it) => it.itemKind === 'pieza-desglose' || it.itemKind === 'accesorio-componente',
    )
  )
}

export function is3DQuoteOrder(order) {
  if (!order) return false
  if (isBreakdownOrder(order)) return true
  const items = Array.isArray(order.items) ? order.items : []
  return items.length > 0 && items.every((i) => i.itemKind === 'impresion-3d')
}

export function getQuoteTermsNote(order, business) {
  const depositPct = Number(business?.defaultDepositPercent) || 50
  const rawNote = String(business?.footerNote || '').trim()
  const is3D = is3DQuoteOrder(order)

  if (is3D) {
    if (!rawNote) {
      return `Para iniciar producción de piezas en impresión 3D se requiere ${depositPct}% de anticipo y aprobación previa del diseño.`
    }
    if (/termos?\s+grabados?\s+(en\s+)?l[aá]ser/i.test(rawNote)) {
      return rawNote.replace(
        /termos?\s+grabados?\s+(en\s+)?l[aá]ser/gi,
        'piezas en impresión 3D',
      )
    }
    if (/grabado\s+l[aá]ser/i.test(rawNote)) {
      return rawNote.replace(/grabado\s+l[aá]ser/gi, 'impresión 3D')
    }
    return rawNote
  }

  return (
    rawNote ||
    `Para iniciar producción de termos grabados en láser se requiere ${depositPct}% de anticipo y aprobación previa del diseño.`
  )
}

export function splitBreakdownItems(items = []) {
  const pieces = []
  const accessories = []
  for (const item of items) {
    if (item?.itemKind === 'accesorio-componente') {
      accessories.push(item)
    } else {
      pieces.push(item)
    }
  }
  return { pieces, accessories }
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

export function getEffectiveRequestedDeposit(order, business) {
  const total = Math.max(0, Number(order?.totals?.total || 0))
  const custom = Math.max(0, Number(order?.requestedDeposit ?? order?.totals?.requestedDeposit ?? 0))
  if (custom > 0 && total > 0) {
    return Math.min(total, Math.round(custom * 100) / 100)
  }
  const pct = Number(business?.defaultDepositPercent) || 50
  return Math.round(((total * pct) / 100) * 100) / 100
}

export function calculateQuoteTotals({
  items = [],
  applyVolumeDiscount = true,
  volumeTiers = [],
  extraDiscountPercent = 0,
  includeIva = false,
  depositAmount = 0,
  requestedDeposit = 0,
  projectMeta = null,
  paymentLink = '',
}) {
  let totalUnits = 0
  let engravedUnits = 0
  let tumblersSubtotal = 0
  let engravingSubtotal = 0
  let piecesUnits = 0
  let piecesSubtotal = 0
  let accessoriesUnits = 0
  let accessoriesSubtotal = 0

  const hasBreakdownItems = items.some(
    (it) => it.itemKind === 'pieza-desglose' || it.itemKind === 'accesorio-componente',
  )

  for (const item of items) {
    const calc = calculateItemTotals(item)
    if (item.itemKind === 'accesorio-componente') {
      accessoriesUnits += calc.quantity
      accessoriesSubtotal += calc.lineSubtotal
    } else if (item.itemKind === 'pieza-desglose') {
      piecesUnits += calc.quantity
      piecesSubtotal += calc.lineSubtotal
      tumblersSubtotal += calc.tumblersSubtotal
    } else {
      totalUnits += calc.quantity
      if (item.hasLaserEngraving) {
        engravedUnits += calc.quantity
      }
      tumblersSubtotal += calc.tumblersSubtotal
      engravingSubtotal += calc.engravingSubtotal
    }
  }

  if (hasBreakdownItems || projectMeta) {
    totalUnits = piecesUnits > 0 ? piecesUnits : accessoriesUnits
  }

  const assemblyCost = Math.max(0, Number(projectMeta?.assemblyCost) || 0)
  const subtotal = tumblersSubtotal + engravingSubtotal + accessoriesSubtotal + assemblyCost
  const autoVolumePercent =
    applyVolumeDiscount && !hasBreakdownItems && !projectMeta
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

  const cleanPaymentLink = String(paymentLink || '').trim()
  const safeRequestedDeposit =
    Number(requestedDeposit) > 0
      ? Math.min(total, Math.round(Number(requestedDeposit) * 100) / 100)
      : 0

  return {
    totalUnits,
    engravedUnits,
    tumblersSubtotal,
    engravingSubtotal,
    piecesUnits,
    piecesSubtotal,
    accessoriesUnits,
    accessoriesSubtotal,
    assemblyCost,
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
    ...(safeRequestedDeposit > 0 ? { requestedDeposit: safeRequestedDeposit } : {}),
    ...(projectMeta ? { projectMeta } : {}),
    ...(cleanPaymentLink ? { paymentLink: cleanPaymentLink } : {}),
  }
}

export function generateOrderFolio(existingOrders = [], sectionId = 'termo-laser') {
  const year = new Date().getFullYear()
  const prefix = sectionId === 'impresion-3d' ? `P3D-${year}-` : `TL-${year}-`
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
  if (item?.itemKind === 'pieza-desglose') {
    return {
      is360: false,
      is3dPrint: true,
      isPieceBreakdown: true,
      hasText: false,
      hasDesign: false,
      baseLabel: 'Pieza',
      extraLabel: '',
      specTitle: item.material ? `Pieza · ${item.material}` : 'Pieza desglosada',
      cleanDimensions: item.dimensions || '',
    }
  }

  if (item?.itemKind === 'accesorio-componente') {
    return {
      is360: false,
      is3dPrint: false,
      isAccessory: true,
      hasText: false,
      hasDesign: false,
      baseLabel: item.category || 'Accesorio / Componente',
      extraLabel: '',
      specTitle: item.category || 'Accesorio / Componente',
      cleanDimensions: '',
    }
  }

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
  const customRequested = Math.max(
    0,
    Number(order?.requestedDeposit ?? order?.totals?.requestedDeposit ?? 0),
  )
  const depositVal =
    order.totals?.depositAmount > 0
      ? order.totals.depositAmount
      : customRequested > 0
        ? Math.min(total, customRequested)
        : Math.round((total * depositPct) / 100)
  const depositCaption =
    order.totals?.depositAmount > 0
      ? `Anticipo pagado: *${formatMXN(depositVal)}*`
      : customRequested > 0
        ? `Anticipo solicitado: *${formatMXN(depositVal)}*`
        : `Anticipo ${depositPct}%: *${formatMXN(depositVal)}*`

  if (isBreakdownOrder(order)) {
    const projectMeta = order.projectMeta || order.totals?.projectMeta || {}
    const { pieces, accessories } = splitBreakdownItems(order.items || [])
    const projectHeader = projectMeta.projectName
      ? `*Proyecto / Pieza final:* ${projectMeta.projectName}`
      : '*Cotización Desglosada por Pieza*'

    const pieceLines = pieces.map((p, idx) => {
      const calc = calculateItemTotals(p)
      const specs = [p.tumblerColor, p.material, p.dimensions].filter(Boolean).join(' · ')
      return `  ${idx + 1}. ${calc.quantity}x ${p.tumblerName}${specs ? ` (${specs})` : ''} — ${formatMXN(calc.lineSubtotal)}`
    })

    const accLines = accessories.map((a) => {
      const calc = calculateItemTotals(a)
      const unit = a.unitLabel ? ` ${a.unitLabel}` : ''
      return `  • ${calc.quantity}${unit} ${a.tumblerName}${a.tumblerColor ? ` (${a.tumblerColor})` : ''} — ${formatMXN(calc.lineSubtotal)}`
    })

    const cleanClabe = String(business?.bankClabe || '').replace(/\s+/g, '')
    const bridgeUrl = isBankBridgeEnabled(business)
      ? buildBankBridgeUrl({ order, client, business })
      : ''
    const breakdownLines = [
      firstName ? `Hola *${firstName}* 👋` : 'Hola 👋',
      '',
      `Te comparto en PDF tu cotización desglosada *${order.folio}* de *${brand}*:`,
      projectHeader,
      ...(pieceLines.length > 0 ? ['*Desglose de piezas:*', ...pieceLines] : []),
      ...(accLines.length > 0 ? ['*Accesorios y componentes:*', ...accLines] : []),
      ...(Number(projectMeta.assemblyCost) > 0
        ? [`• ${projectMeta.assemblyLabel || 'Armado / Ensamble'}: ${formatMXN(projectMeta.assemblyCost)}`]
        : []),
      `• *Precio Neto Total:* *${formatMXN(total)}* (${depositCaption})`,
      ...(business?.showBankDetailsInQuote !== false && cleanClabe
        ? [`• CLABE ${business?.bankName || 'Scotiabank'}: \`\`\`${cleanClabe}\`\`\``]
        : []),
      ...(bridgeUrl ? [`• *Pagar con Mercado Pago:* ${bridgeUrl}`] : []),
      '',
      'En el PDF adjunto viene el desglose con imágenes por pieza, accesorios, vista de cómo se vería armada y código QR para pagar.',
      'Cualquier duda o ajuste, quedamos atentos 🙌',
      '',
      `— ${advisor} | *${brand}*`,
    ]
    return breakdownLines.join('\n')
  }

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
  const bridgeUrl = isBankBridgeEnabled(business)
    ? buildBankBridgeUrl({ order, client, business })
    : ''
  const lines = [
    firstName ? `Hola *${firstName}* 👋` : 'Hola 👋',
    '',
    `Te comparto en PDF tu cotización *${order.folio}* de *${brand}*:`,
    itemSummary,
    `• Total: *${formatMXN(total)}* (${depositCaption})`,
    ...(business?.showBankDetailsInQuote !== false && cleanClabe
      ? [`• CLABE ${business?.bankName || 'Scotiabank'}: \`\`\`${cleanClabe}\`\`\``]
      : []),
    ...(bridgeUrl ? [`• *Pagar con Mercado Pago:* ${bridgeUrl}`] : []),
    '',
    'En el PDF adjunto vienen los detalles completos, QR de pago y datos bancarios.',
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
