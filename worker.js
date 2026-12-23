const SUBPATH_PREFIX = '/Ingeniebros3D'

function isSecretSupabaseKey(key) {
  const value = String(key || '').trim()
  if (!value) return false
  if (value.startsWith('sb_secret_')) return true
  const parts = value.split('.')
  if (parts.length === 3 && parts[0].startsWith('eyJ')) {
    try {
      const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
      const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4)
      const payload = JSON.parse(atob(padded))
      if (payload?.role === 'service_role') return true
    } catch {
      // Ignorar JWT malformado
    }
  }
  return false
}

function getSupabaseServerConfig(env) {
  if (!env || typeof env !== 'object') return null
  const url = String(env.VITE_SUPABASE_URL || env.SUPABASE_URL || '')
    .trim()
    .replace(/\/+$/, '')
  const key = String(
    env.SUPABASE_SERVICE_ROLE_KEY ||
      env.VITE_SUPABASE_ANON_KEY ||
      env.SUPABASE_PUBLISHABLE_KEY ||
      env.VITE_SUPABASE_PUBLISHABLE_KEY ||
      env.SUPABASE_ANON_KEY ||
      '',
  ).trim()
  if (!url || !key) return null
  return { url, key }
}

function getPublicRuntimeEnv(env) {
  if (!env || typeof env !== 'object') return null
  const supabaseUrl = String(env.VITE_SUPABASE_URL || env.SUPABASE_URL || '')
    .trim()
    .replace(/\/+$/, '')
  const supabaseAnonKey = String(
    env.VITE_SUPABASE_ANON_KEY ||
      env.SUPABASE_PUBLISHABLE_KEY ||
      env.VITE_SUPABASE_PUBLISHABLE_KEY ||
      env.SUPABASE_ANON_KEY ||
      '',
  ).trim()

  const mpEnabled = Boolean(String(env.MP_ACCESS_TOKEN || '').trim())
  const hasValidSupabase = Boolean(
    supabaseUrl && supabaseAnonKey && !isSecretSupabaseKey(supabaseAnonKey),
  )

  if (!hasValidSupabase && !mpEnabled) {
    return null
  }
  return {
    ...(hasValidSupabase ? { supabaseUrl, supabaseAnonKey } : {}),
    mpEnabled,
  }
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  })
}

function buildSupabaseHeaders(key, extra = {}) {
  const headers = {
    apikey: key,
    'Content-Type': 'application/json',
    ...extra,
  }
  if (typeof key === 'string' && key.split('.').length === 3 && key.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${key}`
  }
  return headers
}

async function fetchMpPayment(accessToken, paymentId) {
  const cleanId = String(paymentId || '').replace(/[^0-9]/g, '')
  if (!cleanId) return null
  const res = await fetch(`https://api.mercadopago.com/v1/payments/${cleanId}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json',
    },
  })
  if (!res.ok) return null
  return res.json()
}

async function syncApprovedPaymentToSupabase(env, payment) {
  const sb = getSupabaseServerConfig(env)
  if (!sb || !payment || payment.status !== 'approved') {
    return { synced: false, reason: 'not-approved-or-no-supabase' }
  }

  const folio = String(payment.external_reference || payment.metadata?.folio || '').trim()
  if (!folio) return { synced: false, reason: 'no-folio' }

  const paymentId = String(payment.id || '')
  const grossPaid = Math.max(0, Number(payment.transaction_amount || 0))
  const metaNet = Math.max(0, Number(payment.metadata?.net_amount || 0))
  const paidAmount = metaNet > 0 && metaNet <= grossPaid ? metaNet : grossPaid
  if (!(paidAmount > 0)) return { synced: false, reason: 'zero-amount' }

  const queryRes = await fetch(
    `${sb.url}/rest/v1/ing3d_orders?folio=eq.${encodeURIComponent(folio)}&select=*&limit=1`,
    { headers: buildSupabaseHeaders(sb.key) },
  )
  if (!queryRes.ok) return { synced: false, reason: 'order-fetch-error' }
  const rows = await queryRes.json()
  const orderRow = Array.isArray(rows) ? rows[0] : null
  if (!orderRow) return { synced: false, reason: 'order-not-found' }

  const totals =
    orderRow.totals_json && typeof orderRow.totals_json === 'object' ? orderRow.totals_json : {}
  const existingPayments = Array.isArray(totals.mpPayments) ? totals.mpPayments : []

  // Idempotencia: no duplicar si el mismo paymentId ya fue aplicado
  if (existingPayments.some((p) => String(p.id) === paymentId)) {
    return { synced: true, alreadyApplied: true, folio, depositAmount: orderRow.deposit_amount }
  }

  const orderTotal = Math.max(0, Number(totals.total || 0))
  const prevDeposit = Math.max(0, Number(orderRow.deposit_amount || totals.depositAmount || 0))
  const nextDeposit =
    orderTotal > 0 ? Math.min(orderTotal, Number((prevDeposit + paidAmount).toFixed(2))) : Number((prevDeposit + paidAmount).toFixed(2))
  const nextBalance = Math.max(0, Number((orderTotal - nextDeposit).toFixed(2)))

  const nextTotals = {
    ...totals,
    depositAmount: nextDeposit,
    balanceDue: nextBalance,
    mpPayments: [
      ...existingPayments,
      {
        id: paymentId,
        amount: paidAmount,
        grossAmount: grossPaid,
        status: payment.status,
        method: payment.payment_method_id || payment.payment_type_id || 'mercadopago',
        paidAt: payment.date_approved || new Date().toISOString(),
      },
    ],
  }

  const nextStatus = orderRow.status === 'cotizado' ? 'aprobado' : orderRow.status

  const patchRes = await fetch(
    `${sb.url}/rest/v1/ing3d_orders?id=eq.${encodeURIComponent(orderRow.id)}`,
    {
      method: 'PATCH',
      headers: buildSupabaseHeaders(sb.key, { Prefer: 'return=minimal' }),
      body: JSON.stringify({
        deposit_amount: nextDeposit,
        status: nextStatus,
        totals_json: nextTotals,
        updated_at: new Date().toISOString(),
      }),
    },
  )

  return {
    synced: patchRes.ok,
    folio,
    depositAmount: nextDeposit,
    balanceDue: nextBalance,
    status: nextStatus,
  }
}

function sanitizeReturnUrl(rawReturnUrl, requestUrl) {
  try {
    const parsed = new URL(String(rawReturnUrl || ''))
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return `${requestUrl.origin}${SUBPATH_PREFIX}/?pagar=1`
    }
    // Solo permitir mismo origen o inventa-sys.com
    const allowedHosts = new Set([requestUrl.hostname, 'inventa-sys.com', 'www.inventa-sys.com'])
    if (!allowedHosts.has(parsed.hostname)) {
      return `${requestUrl.origin}${SUBPATH_PREFIX}/?pagar=1`
    }
    parsed.searchParams.delete('mp_status')
    parsed.searchParams.delete('payment_id')
    parsed.searchParams.delete('collection_id')
    parsed.searchParams.delete('collection_status')
    parsed.searchParams.delete('preference_id')
    return parsed.toString()
  } catch {
    return `${requestUrl.origin}${SUBPATH_PREFIX}/?pagar=1`
  }
}

function appendQueryParam(baseUrl, key, value) {
  const u = new URL(baseUrl)
  u.searchParams.set(key, value)
  return u.toString()
}

async function handleMercadoPagoApi(request, env, assetPath, url) {
  const accessToken = String(env?.MP_ACCESS_TOKEN || '').trim()

  // 1. Estado de configuración (no expone secretos)
  if (assetPath === '/api/mp/status' && request.method === 'GET') {
    return jsonResponse({
      configured: Boolean(accessToken),
      sandbox: accessToken.startsWith('TEST-'),
    })
  }

  // 2. Crear Preferencia de Mercado Pago Checkout Pro
  if (assetPath === '/api/mp/create-preference' && request.method === 'POST') {
    if (!accessToken) {
      return jsonResponse(
        {
          ok: false,
          error:
            'Mercado Pago no está configurado en el servidor. Agrega MP_ACCESS_TOKEN en las variables de entorno de Cloudflare.',
        },
        503,
      )
    }

    let body = null
    try {
      body = await request.json()
    } catch {
      return jsonResponse({ ok: false, error: 'Cuerpo JSON inválido.' }, 400)
    }

    const amount = Math.round(Number(body?.amount || 0) * 100) / 100
    if (!Number.isFinite(amount) || amount < 1 || amount > 500000) {
      return jsonResponse({ ok: false, error: 'Monto inválido para Mercado Pago.' }, 400)
    }
    const rawNet = Math.round(Number(body?.netAmount || 0) * 100) / 100
    const netAmount =
      Number.isFinite(rawNet) && rawNet >= 1 && rawNet <= amount ? rawNet : amount

    const folio = String(body?.folio || '').trim().slice(0, 48)
    const brand = String(body?.brand || 'Ingeniebros 3D').trim().slice(0, 60)
    const paymentType = String(body?.paymentType || 'Pago').trim().slice(0, 40)
    const itemTitle = String(
      body?.title ||
        `${brand}${folio ? ` · Folio ${folio}` : ''} (${paymentType} · incl. comisión MP)`,
    ).slice(0, 200)

    const cleanReturn = sanitizeReturnUrl(body?.returnUrl, url)
    const isHttps = cleanReturn.startsWith('https://')

    const preferencePayload = {
      items: [
        {
          id: folio || 'ING3D-PAGO',
          title: itemTitle,
          quantity: 1,
          currency_id: 'MXN',
          unit_price: amount,
        },
      ],
      payment_methods: {
        installments: 1,
        default_installments: 1,
      },
      external_reference: folio || `ING3D-${Date.now()}`,
      statement_descriptor: 'INGENIEBROS 3D',
      metadata: {
        folio,
        payment_type: paymentType,
        brand,
        net_amount: netAmount,
      },
      back_urls: {
        success: appendQueryParam(cleanReturn, 'mp_status', 'approved'),
        pending: appendQueryParam(cleanReturn, 'mp_status', 'pending'),
        failure: appendQueryParam(cleanReturn, 'mp_status', 'failure'),
      },
      ...(isHttps ? { auto_return: 'approved' } : {}),
      ...(url.origin.startsWith('https://')
        ? { notification_url: `${url.origin}${SUBPATH_PREFIX}/api/mp/webhook` }
        : {}),
    }

    const clientEmail = String(body?.clientEmail || '').trim()
    const clientName = String(body?.clientName || '').trim()
    if (clientEmail || clientName) {
      preferencePayload.payer = {
        ...(clientName ? { name: clientName.slice(0, 80) } : {}),
        ...(clientEmail ? { email: clientEmail.slice(0, 120) } : {}),
      }
    }

    const mpRes = await fetch('https://api.mercadopago.com/checkout/preferences', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(preferencePayload),
    })

    const mpData = await mpRes.json().catch(() => null)
    if (!mpRes.ok || !mpData?.init_point) {
      return jsonResponse(
        {
          ok: false,
          error:
            mpData?.message ||
            mpData?.error ||
            `Error de Mercado Pago (HTTP ${mpRes.status}).`,
        },
        502,
      )
    }

    const isSandbox = accessToken.startsWith('TEST-')
    return jsonResponse({
      ok: true,
      id: mpData.id,
      checkoutUrl: isSandbox ? mpData.sandbox_init_point || mpData.init_point : mpData.init_point,
      init_point: mpData.init_point,
      sandbox_init_point: mpData.sandbox_init_point,
    })
  }

  // 3. Verificar pago al regresar de Checkout Pro y sincronizar en Supabase
  if (assetPath === '/api/mp/verify-payment' && request.method === 'GET') {
    if (!accessToken) {
      return jsonResponse({ ok: false, error: 'Mercado Pago no configurado.' }, 503)
    }
    const paymentId = url.searchParams.get('payment_id') || url.searchParams.get('collection_id') || ''
    if (!paymentId) {
      return jsonResponse({ ok: false, error: 'Falta payment_id.' }, 400)
    }
    const payment = await fetchMpPayment(accessToken, paymentId)
    if (!payment) {
      return jsonResponse({ ok: false, error: 'No se pudo consultar el pago en Mercado Pago.' }, 404)
    }
    const syncResult =
      payment.status === 'approved'
        ? await syncApprovedPaymentToSupabase(env, payment)
        : { synced: false }

    return jsonResponse({
      ok: true,
      paymentId: String(payment.id),
      status: payment.status,
      statusDetail: payment.status_detail || '',
      amount: Number(payment.transaction_amount || 0),
      folio: payment.external_reference || '',
      method: payment.payment_method_id || '',
      sync: syncResult,
    })
  }

  // 4. Webhook / IPN oficial de Mercado Pago
  if (assetPath === '/api/mp/webhook' && (request.method === 'POST' || request.method === 'GET')) {
    if (!accessToken) {
      return jsonResponse({ ok: true, ignored: 'not-configured' }, 200)
    }

    let paymentId =
      url.searchParams.get('data.id') ||
      (url.searchParams.get('topic') === 'payment' ? url.searchParams.get('id') : '') ||
      ''

    if (!paymentId && request.method === 'POST') {
      try {
        const body = await request.json()
        if (body?.type === 'payment' || body?.topic === 'payment' || body?.action?.startsWith('payment.')) {
          paymentId = String(body?.data?.id || body?.id || '')
        }
      } catch {
        // Ignorar payload vacío
      }
    }

    if (paymentId) {
      const payment = await fetchMpPayment(accessToken, paymentId)
      if (payment?.status === 'approved') {
        await syncApprovedPaymentToSupabase(env, payment)
      }
    }

    return jsonResponse({ ok: true }, 200)
  }

  return jsonResponse({ ok: false, error: 'Endpoint no encontrado' }, 404)
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)

    if (url.pathname.toLowerCase() === SUBPATH_PREFIX.toLowerCase()) {
      url.pathname = `${SUBPATH_PREFIX}/`
      return Response.redirect(url.toString(), 308)
    }

    let assetPath = url.pathname
    if (assetPath.toLowerCase().startsWith(`${SUBPATH_PREFIX.toLowerCase()}/`)) {
      assetPath = assetPath.slice(SUBPATH_PREFIX.length) || '/'
    }

    // Endpoints de pasarela Mercado Pago Checkout Pro + Webhook
    if (assetPath.startsWith('/api/mp/')) {
      return handleMercadoPagoApi(request, env, assetPath, url)
    }

    if (assetPath === '/') {
      assetPath = '/index.html'
    }

    const assetUrl = new URL(url.toString())
    assetUrl.pathname = assetPath

    const response = await env.ASSETS.fetch(new Request(assetUrl.toString(), request))

    if (assetPath === '/sw.js') {
      const headers = new Headers(response.headers)
      headers.set('Service-Worker-Allowed', `${SUBPATH_PREFIX}/`)
      headers.set('Cache-Control', 'no-cache, no-store, must-revalidate')
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      })
    }

    if (assetPath === '/manifest.webmanifest') {
      const headers = new Headers(response.headers)
      headers.set('Content-Type', 'application/manifest+json; charset=utf-8')
      headers.set('Cache-Control', 'public, max-age=3600')
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      })
    }

    const contentType = response.headers.get('content-type') || ''
    if (contentType.includes('text/html')) {
      const runtimeEnv = getPublicRuntimeEnv(env)
      if (runtimeEnv) {
        const html = await response.text()
        const safeJson = JSON.stringify(runtimeEnv).replace(/</g, '\\u003c')
        const injection = `<script>window.__ING3D_ENV__=${safeJson};</script>`
        const updatedHtml = html.includes('</head>')
          ? html.replace('</head>', `    ${injection}\n  </head>`)
          : `${injection}\n${html}`
        const headers = new Headers(response.headers)
        headers.set('Cache-Control', 'no-cache, no-store, must-revalidate')
        headers.delete('content-length')
        return new Response(updatedHtml, {
          status: response.status,
          statusText: response.statusText,
          headers,
        })
      }
    }

    return response
  },
}
