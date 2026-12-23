import { assetUrl } from './assets'

// Tarifas estándar Mercado Pago México Checkout Pro (dinero al instante: 3.49% + $4.00 MXN + 16% IVA sobre comisión)
const MP_RATE_WITH_IVA = 0.0349 * 1.16 // 0.040484 (~4.05%)
const MP_FIXED_WITH_IVA = 4.0 * 1.16 // 4.64 MXN

export function calculateMercadoPagoGross(netAmount) {
  const net = Math.max(0, Math.round(Number(netAmount || 0) * 100) / 100)
  if (!(net > 0)) {
    return { netAmount: 0, feeAmount: 0, grossAmount: 0 }
  }
  const gross = Math.round(((net + MP_FIXED_WITH_IVA) / (1 - MP_RATE_WITH_IVA)) * 100) / 100
  const fee = Math.max(0, Math.round((gross - net) * 100) / 100)
  return { netAmount: net, feeAmount: fee, grossAmount: gross }
}

export function isMercadoPagoRuntimeEnabled() {
  if (typeof window === 'undefined') return false
  return Boolean(window.__ING3D_ENV__?.mpEnabled)
}

export async function checkMercadoPagoStatus() {
  try {
    const res = await fetch(assetUrl('api/mp/status'), {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    })
    if (!res.ok) return { configured: false, sandbox: false }
    const data = await res.json()
    return {
      configured: Boolean(data?.configured),
      sandbox: Boolean(data?.sandbox),
    }
  } catch {
    return { configured: isMercadoPagoRuntimeEnabled(), sandbox: false }
  }
}

export async function createMercadoPagoCheckout({
  folio,
  brand,
  amount,
  netAmount,
  paymentType,
  clientName,
  clientEmail,
  returnUrl,
}) {
  const res = await fetch(assetUrl('api/mp/create-preference'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      folio,
      brand,
      amount,
      netAmount,
      paymentType,
      clientName,
      clientEmail,
      returnUrl: returnUrl || (typeof window !== 'undefined' ? window.location.href : ''),
    }),
  })

  const data = await res.json().catch(() => null)
  if (!res.ok || !data?.ok || !data?.checkoutUrl) {
    throw new Error(data?.error || 'No se pudo iniciar el pago con Mercado Pago.')
  }
  return data
}

export async function verifyMercadoPagoPayment(paymentId) {
  if (!paymentId) return null
  try {
    const res = await fetch(
      `${assetUrl('api/mp/verify-payment')}?payment_id=${encodeURIComponent(paymentId)}`,
      {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      },
    )
    if (!res.ok) return null
    return res.json()
  } catch {
    return null
  }
}
