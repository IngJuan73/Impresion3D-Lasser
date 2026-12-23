import { assetUrl } from './assets'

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
