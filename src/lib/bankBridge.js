import QRCode from 'qrcode'

export const MEXICAN_BANKS = [
  {
    id: 'bbva',
    name: 'BBVA',
    subtitle: 'BBVA México',
    accent: '#004481',
    badgeBg: 'bg-[#004481]/25 border-[#1973b8]/45 text-[#7cc4ff]',
    dotColor: '#1973b8',
    url: 'https://www.bbva.mx/',
  },
  {
    id: 'nu',
    name: 'Nu',
    subtitle: 'Nu México',
    accent: '#820ad1',
    badgeBg: 'bg-[#820ad1]/25 border-[#a855f7]/45 text-[#d8b4fe]',
    dotColor: '#a855f7',
    url: 'https://nu.com.mx/',
  },
  {
    id: 'santander',
    name: 'Santander',
    subtitle: 'SuperMóvil',
    accent: '#ec0000',
    badgeBg: 'bg-[#ec0000]/20 border-[#ef4444]/40 text-[#fca5a5]',
    dotColor: '#ef4444',
    url: 'https://www.santander.com.mx/',
  },
  {
    id: 'banamex',
    name: 'Banamex',
    subtitle: 'Móvil Banamex',
    accent: '#005eb8',
    badgeBg: 'bg-[#005eb8]/25 border-[#38bdf8]/40 text-[#7dd3fc]',
    dotColor: '#38bdf8',
    url: 'https://www.banamex.com/',
  },
  {
    id: 'banorte',
    name: 'Banorte',
    subtitle: 'Banorte Móvil',
    accent: '#eb0029',
    badgeBg: 'bg-[#eb0029]/20 border-[#fb7185]/40 text-[#fda4af]',
    dotColor: '#fb7185',
    url: 'https://www.banorte.com/',
  },
  {
    id: 'scotiabank',
    name: 'Scotiabank',
    subtitle: 'ScotiaMóvil',
    accent: '#dc2626',
    badgeBg: 'bg-[#dc2626]/20 border-[#f87171]/40 text-[#fca5a5]',
    dotColor: '#dc2626',
    url: 'https://www.scotiabank.com.mx/',
  },
  {
    id: 'mercadopago',
    name: 'Mercado Pago',
    subtitle: 'Wallet / SPEI',
    accent: '#009ee3',
    badgeBg: 'bg-[#009ee3]/20 border-[#38bdf8]/40 text-[#7dd3fc]',
    dotColor: '#009ee3',
    url: 'https://www.mercadopago.com.mx/',
  },
  {
    id: 'hsbc',
    name: 'HSBC',
    subtitle: 'HSBC México',
    accent: '#db0011',
    badgeBg: 'bg-[#db0011]/20 border-[#f87171]/40 text-[#fecaca]',
    dotColor: '#db0011',
    url: 'https://www.hsbc.com.mx/',
  },
  {
    id: 'heybanco',
    name: 'Hey Banco',
    subtitle: 'Banca Digital',
    accent: '#0ea5e9',
    badgeBg: 'bg-slate-800/80 border-slate-500/40 text-slate-200',
    dotColor: '#e2e8f0',
    url: 'https://banco.hey.inc/',
  },
]

export function getEffectiveCardPaymentUrl(order, business) {
  const orderLink = String(order?.paymentLink || order?.totals?.paymentLink || '').trim()
  if (orderLink && /^https?:\/\//i.test(orderLink)) return orderLink
  const bizLink = String(business?.cardPaymentUrl || '').trim()
  if (bizLink && /^https?:\/\//i.test(bizLink)) return bizLink
  return ''
}

export function isBankBridgeEnabled(business) {
  return business?.enableBankBridge !== false && business?.showBankDetailsInQuote !== false
}

/**
 * Construye la URL compacta del Puente Bancario (Bank Bridge) que se incrusta
 * en el QR del PDF, en la cotización web y en el mensaje de WhatsApp.
 */
export function buildBankBridgeUrl({ order, client, business }) {
  const cleanClabe = String(business?.bankClabe || '').replace(/\s+/g, '')
  const cardUrl = getEffectiveCardPaymentUrl(order, business)
  if (!cleanClabe && !cardUrl) return ''

  let base = String(business?.publicUrl || '').trim().replace(/\/+$/, '')
  if (!base && typeof window !== 'undefined' && window.location?.origin) {
    const pathname = window.location.pathname.replace(/\/+$/, '')
    base = `${window.location.origin}${pathname}`
  }
  if (!base) return ''

  const total = Number(order?.totals?.total || 0)
  const depositPct = Number(business?.defaultDepositPercent) || 50
  const recordedDeposit = Number(order?.totals?.depositAmount || 0)
  const balanceDue = Number(order?.totals?.balanceDue ?? total)
  const customRequested = Math.max(
    0,
    Number(order?.requestedDeposit ?? order?.totals?.requestedDeposit ?? 0),
  )
  const suggestedDeposit =
    recordedDeposit > 0
      ? Math.max(0, balanceDue)
      : customRequested > 0
        ? Math.min(total, Math.round(customRequested * 100) / 100)
        : Math.round(((total * depositPct) / 100) * 100) / 100

  const params = new URLSearchParams()
  params.set('pagar', '1')
  if (order?.folio) params.set('f', order.folio)
  if (total > 0) params.set('t', String(Number(total.toFixed(2))))
  if (suggestedDeposit > 0) params.set('a', String(Number(suggestedDeposit.toFixed(2))))
  if (recordedDeposit === 0 && customRequested > 0) params.set('ca', '1')
  if (recordedDeposit > 0) params.set('d', String(Number(recordedDeposit.toFixed(2))))
  if (cleanClabe) params.set('c', cleanClabe)
  if (business?.bankName) params.set('b', business.bankName)
  if (business?.bankHolder) params.set('h', business.bankHolder)
  if (business?.name && business.name !== 'Ingeniebros 3D') params.set('e', business.name)

  const bizPhoneDigits = String(business?.phone || '').replace(/\D/g, '')
  if (bizPhoneDigits) params.set('w', bizPhoneDigits)

  const firstClientName = String(client?.name || '').trim().split(/\s+/)[0]
  if (firstClientName) params.set('n', firstClientName.slice(0, 24))

  if (cardUrl) {
    params.set('p', cardUrl)
    if (business?.cardPaymentProvider) {
      params.set('pp', String(business.cardPaymentProvider).slice(0, 30))
    }
  }

  return `${base}/?${params.toString()}`
}

/**
 * Parsea parámetros tanto del nuevo Bank Bridge (?pagar=1) como del formato anterior (?copiar-clabe=1).
 */
export function parseBankBridgeParams(params) {
  const clabe = String(params.get('c') || params.get('clabe') || '').replace(/\s+/g, '')
  const titular = params.get('h') || params.get('titular') || 'Juan Pablo Dominguez Barajas'
  const banco = params.get('b') || params.get('banco') || 'Scotiabank'
  const folio = params.get('f') || params.get('folio') || ''
  const total = Number(params.get('t') || params.get('monto') || 0)
  const recordedDeposit = Number(params.get('d') || 0)
  const isCustomAdvance = params.get('ca') === '1'
  const suggestedRaw = Number(params.get('a') || 0)
  const suggestedAmount =
    suggestedRaw > 0
      ? suggestedRaw
      : total > 0
        ? Math.round(total * 50) / 100
        : 0
  const balanceDue = Math.max(0, total - recordedDeposit)
  const brand = params.get('e') || params.get('empresa') || 'Ingeniebros 3D'
  const businessPhone = String(params.get('w') || '').replace(/\D/g, '')
  const clientName = params.get('n') || ''
  const rawCardUrl = String(params.get('p') || '').trim()
  const cardPaymentUrl = /^https?:\/\//i.test(rawCardUrl) ? rawCardUrl : ''
  const cardPaymentProvider = params.get('pp') || 'Tarjeta / Link de Pago'

  return {
    clabe,
    titular,
    banco,
    folio,
    total,
    recordedDeposit,
    isCustomAdvance,
    balanceDue,
    suggestedAmount,
    brand,
    businessPhone,
    clientName,
    cardPaymentUrl,
    cardPaymentProvider,
  }
}

export async function generateQrDataUrl(text, width = 220) {
  if (!text) return ''
  try {
    return await QRCode.toDataURL(String(text), {
      width,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#090d16',
        light: '#ffffff',
      },
    })
  } catch {
    return ''
  }
}

/**
 * Dibuja un código QR nítido (pixel-perfect) directamente en un canvas 2D para el PDF.
 */
export function drawQrCodeOnCanvas(ctx, text, x, y, size) {
  if (!text || !ctx) return false
  try {
    const qr = QRCode.create(String(text), { errorCorrectionLevel: 'M' })
    const count = qr.modules.size
    const quiet = 2
    const totalModules = count + quiet * 2
    const cell = size / totalModules

    ctx.save()
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(x, y, size, size)

    ctx.fillStyle = '#090d16'
    for (let row = 0; row < count; row++) {
      for (let col = 0; col < count; col++) {
        if (qr.modules.get(row, col)) {
          const rx = x + (col + quiet) * cell
          const ry = y + (row + quiet) * cell
          ctx.fillRect(rx, ry, Math.ceil(cell), Math.ceil(cell))
        }
      }
    }
    ctx.restore()
    return true
  } catch {
    return false
  }
}
