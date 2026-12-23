import { assetUrl } from './assets'
import { getTumblerColorZone } from '../data/catalog'

function getSupabaseConfig() {
  const runtime =
    typeof window !== 'undefined' && window.__ING3D_ENV__ && typeof window.__ING3D_ENV__ === 'object'
      ? window.__ING3D_ENV__
      : null

  const url = String(import.meta.env.VITE_SUPABASE_URL || runtime?.supabaseUrl || '')
    .trim()
    .replace(/\/+$/, '')

  const key = String(
    import.meta.env.VITE_SUPABASE_ANON_KEY ||
      import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
      runtime?.supabaseAnonKey ||
      '',
  ).trim()

  return { url, key }
}

function isJwtKey(key) {
  return typeof key === 'string' && key.split('.').length === 3 && key.startsWith('eyJ')
}

export function isSupabaseConfigured() {
  const { url, key } = getSupabaseConfig()
  return Boolean(url && key && !key.startsWith('sb_secret_'))
}

function getHeaders(extra = {}) {
  const { key } = getSupabaseConfig()
  const headers = {
    apikey: key,
    'Content-Type': 'application/json',
    ...extra,
  }
  // Las claves legacy `anon` son JWT y aceptan Authorization: Bearer;
  // las nuevas `sb_publishable_...` usan solo el header `apikey`.
  if (isJwtKey(key)) {
    headers.Authorization = `Bearer ${key}`
  }
  return headers
}

async function restRequest(path, options = {}) {
  if (!isSupabaseConfigured()) return { ok: false, data: null, error: 'Supabase no configurado' }
  const { url } = getSupabaseConfig()
  try {
    const response = await fetch(`${url}/rest/v1/${path}`, {
      ...options,
      headers: getHeaders(options.headers),
    })

    if (!response.ok) {
      const errorText = await response.text().catch(() => response.statusText)
      return { ok: false, data: null, error: errorText || `HTTP ${response.status}` }
    }

    if (response.status === 204) {
      return { ok: true, data: null, error: null }
    }

    const text = await response.text()
    const data = text ? JSON.parse(text) : null
    return { ok: true, data, error: null }
  } catch (error) {
    return { ok: false, data: null, error: error?.message || 'Error de red' }
  }
}

function mapClientToRow(client) {
  return {
    id: client.id,
    name: client.name || 'Cliente',
    phone: client.phone || '',
    email: client.email || '',
    company: client.company || '',
    notes: client.notes || '',
    created_at: client.createdAt || new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }
}

function mapRowToClient(row) {
  return {
    id: row.id,
    name: row.name || '',
    phone: row.phone || '',
    email: row.email || '',
    company: row.company || '',
    notes: row.notes || '',
    createdAt: row.created_at || new Date().toISOString(),
  }
}

function mapOrderToRow(order) {
  const projectMeta = order.projectMeta || order.totals?.projectMeta || null
  const paymentLink = String(order.paymentLink || order.totals?.paymentLink || '').trim()
  const requestedDeposit = Number(order.requestedDeposit ?? order.totals?.requestedDeposit ?? 0) || 0
  const totalsJson = {
    ...(order.totals || {}),
    ...(projectMeta ? { projectMeta } : {}),
    ...(paymentLink ? { paymentLink } : {}),
    ...(requestedDeposit > 0 ? { requestedDeposit } : {}),
  }

  return {
    id: order.id,
    folio: order.folio,
    section_id: order.sectionId || 'termo-laser',
    source: order.source || 'admin',
    client_id: order.clientId,
    status: order.status || 'cotizado',
    items_json: Array.isArray(order.items) ? order.items : [],
    apply_volume_discount: Boolean(order.applyVolumeDiscount),
    extra_discount_percent: Number(order.extraDiscountPercent || 0),
    include_iva: Boolean(order.includeIva),
    deposit_amount: Number(order.depositAmount || 0),
    delivery_date: order.deliveryDate || '',
    general_notes: order.generalNotes || '',
    totals_json: totalsJson,
    created_at: order.createdAt || new Date().toISOString(),
    updated_at: order.updatedAt || new Date().toISOString(),
  }
}

function mapRowToOrder(row) {
  const items = Array.isArray(row.items_json)
    ? row.items_json.map((it) => ({
        ...it,
        tumblerImage: it.tumblerImage ? assetUrl(it.tumblerImage) : it.tumblerImage,
      }))
    : []

  const totals = row.totals_json || {}

  return {
    id: row.id,
    folio: row.folio,
    sectionId: row.section_id || 'termo-laser',
    source: row.source || 'admin',
    clientId: row.client_id,
    status: row.status || 'cotizado',
    items,
    projectMeta: totals?.projectMeta || null,
    paymentLink: totals?.paymentLink || '',
    requestedDeposit: Number(totals?.requestedDeposit || 0) || 0,
    applyVolumeDiscount: Boolean(row.apply_volume_discount),
    extraDiscountPercent: Number(row.extra_discount_percent || 0),
    includeIva: Boolean(row.include_iva),
    depositAmount: Number(row.deposit_amount || 0),
    deliveryDate: row.delivery_date || '',
    generalNotes: row.general_notes || '',
    totals,
    createdAt: row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || new Date().toISOString(),
  }
}

export async function fetchCloudState() {
  if (!isSupabaseConfigured()) return { ok: false, configured: false, data: null }

  const [settingsRes, clientsRes, ordersRes] = await Promise.all([
    restRequest('ing3d_settings?id=eq.default&select=*'),
    restRequest('ing3d_clients?select=*&order=created_at.desc'),
    restRequest('ing3d_orders?select=*&order=updated_at.desc'),
  ])

  if (!settingsRes.ok || !clientsRes.ok || !ordersRes.ok) {
    return {
      ok: false,
      configured: true,
      error: settingsRes.error || clientsRes.error || ordersRes.error,
      data: null,
    }
  }

  const settingsRow = Array.isArray(settingsRes.data) ? settingsRes.data[0] : null
  const clients = Array.isArray(clientsRes.data) ? clientsRes.data.map(mapRowToClient) : []
  const orders = Array.isArray(ordersRes.data) ? ordersRes.data.map(mapRowToOrder) : []

  const hasCloudData = Boolean(settingsRow || clients.length > 0 || orders.length > 0)

  return {
    ok: true,
    configured: true,
    hasCloudData,
    data: {
      business:
        settingsRow?.business_json && Object.keys(settingsRow.business_json).length > 0
          ? {
              ...settingsRow.business_json,
              bankCardImage: settingsRow.business_json.bankCardImage
                ? assetUrl(settingsRow.business_json.bankCardImage)
                : undefined,
            }
          : null,
      tumblers:
        Array.isArray(settingsRow?.tumblers_json) && settingsRow.tumblers_json.length > 0
          ? settingsRow.tumblers_json.map((t) => ({
              ...t,
              colorZone: getTumblerColorZone(t.id),
              image: t.image ? assetUrl(t.image) : t.image,
              studioImage: t.studioImage ? assetUrl(t.studioImage) : t.studioImage,
            }))
          : null,
      engravingTypes:
        Array.isArray(settingsRow?.engraving_types_json) &&
        settingsRow.engraving_types_json.length > 0
          ? settingsRow.engraving_types_json
          : null,
      volumeTiers:
        Array.isArray(settingsRow?.volume_tiers_json) && settingsRow.volume_tiers_json.length > 0
          ? settingsRow.volume_tiers_json
          : null,
      clients,
      orders,
    },
  }
}

export async function upsertCloudSettings({ business, tumblers, engravingTypes, volumeTiers }) {
  return restRequest('ing3d_settings?on_conflict=id', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify([
      {
        id: 'default',
        business_json: business || {},
        tumblers_json: tumblers || [],
        engraving_types_json: engravingTypes || [],
        volume_tiers_json: volumeTiers || [],
        updated_at: new Date().toISOString(),
      },
    ]),
  })
}

export async function upsertCloudClient(client) {
  if (!client?.id) return { ok: false }
  return restRequest('ing3d_clients?on_conflict=id', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify([mapClientToRow(client)]),
  })
}

export async function deleteCloudClient(clientId) {
  if (!clientId) return { ok: false }
  return restRequest(`ing3d_clients?id=eq.${encodeURIComponent(clientId)}`, {
    method: 'DELETE',
  })
}

export async function upsertCloudOrder(order) {
  if (!order?.id) return { ok: false }
  return restRequest('ing3d_orders?on_conflict=id', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify([mapOrderToRow(order)]),
  })
}

export async function deleteCloudOrder(orderId) {
  if (!orderId) return { ok: false }
  return restRequest(`ing3d_orders?id=eq.${encodeURIComponent(orderId)}`, {
    method: 'DELETE',
  })
}

export async function pushFullStoreToCloud(store) {
  if (!isSupabaseConfigured() || !store) return { ok: false, error: 'Supabase no configurado' }

  const settingsRes = await upsertCloudSettings({
    business: store.business,
    tumblers: store.tumblers,
    engravingTypes: store.engravingTypes,
    volumeTiers: store.volumeTiers,
  })
  if (!settingsRes.ok) return settingsRes

  if (Array.isArray(store.clients) && store.clients.length > 0) {
    const clientsRes = await restRequest('ing3d_clients?on_conflict=id', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(store.clients.map(mapClientToRow)),
    })
    if (!clientsRes.ok) return clientsRes
  }

  if (Array.isArray(store.orders) && store.orders.length > 0) {
    const ordersRes = await restRequest('ing3d_orders?on_conflict=id', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(store.orders.map(mapOrderToRow)),
    })
    if (!ordersRes.ok) return ordersRes
  }

  return { ok: true, error: null }
}
