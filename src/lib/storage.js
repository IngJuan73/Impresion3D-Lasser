import {
  DEFAULT_BUSINESS_PROFILE,
  DEFAULT_ENGRAVING_TYPES,
  DEFAULT_TUMBLERS,
  DEFAULT_VOLUME_TIERS,
} from '../data/catalog'
import { assetUrl } from './assets'
import { calculateQuoteTotals } from './pricing'

const STORAGE_KEY = 'impresion3d_lasser_store_v1'

export function createId(prefix = 'id') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
}

function buildSeedState() {
  const now = new Date()
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000)

  const clients = [
    {
      id: 'cli_demo_1',
      name: 'Mariana López',
      phone: '55 4821 9034',
      email: 'mariana.lopez@ejemplo.com',
      company: 'Estudio Creativo Norte',
      notes: 'Cliente frecuente, prefiere tipografía elegante y confirmación por WhatsApp.',
      createdAt: yesterday.toISOString(),
    },
    {
      id: 'cli_demo_2',
      name: 'Carlos Hernández',
      phone: '55 3190 4412',
      email: 'carlos@corporativo-demo.mx',
      company: 'Constructora Hernández',
      notes: 'Suele pedir termos MEWAY por volumen para regalos corporativos.',
      createdAt: now.toISOString(),
    },
  ]

  const sampleItemsOrder1 = [
    {
      id: 'item_demo_1',
      tumblerId: 'owala-32oz-vvd',
      tumblerName: DEFAULT_TUMBLERS[0].name,
      tumblerImage: DEFAULT_TUMBLERS[0].image,
      tumblerColor: DEFAULT_TUMBLERS[0].color,
      quantity: 1,
      unitTumblerPrice: DEFAULT_TUMBLERS[0].basePrice,
      hasLaserEngraving: true,
      engravingTypeId: 'combinado',
      engravingTypeLabel: 'Texto + Logo (Combinado)',
      unitEngravingPrice: 150,
      engravingText: 'Mariana L.',
      engravingFont: 'elegant',
      engravingPosition: 'vertical-lateral',
      engravingDimensions: '4 x 11 cm',
      engravingDesignName: 'Logo minimalista hoja dorada (vectorizado)',
      engravingDesignImage: '',
      engravingNotes: 'Centrar debajo del cuello del termo Owala, acabado acero cepillado limpio.',
    },
  ]

  const sampleItemsOrder2 = [
    {
      id: 'item_demo_2',
      tumblerId: 'meway-20oz-gen',
      tumblerName: DEFAULT_TUMBLERS[1].name,
      tumblerImage: DEFAULT_TUMBLERS[1].image,
      tumblerColor: DEFAULT_TUMBLERS[1].color,
      quantity: 12,
      unitTumblerPrice: DEFAULT_TUMBLERS[1].basePrice,
      hasLaserEngraving: true,
      engravingTypeId: 'logo',
      engravingTypeLabel: 'Logo / Imagen / Vector',
      unitEngravingPrice: 120,
      engravingText: 'CONSTRUCTORA HERNÁNDEZ',
      engravingFont: 'bold',
      engravingPosition: 'frente-centrado',
      engravingDimensions: '6 x 6 cm',
      engravingDesignName: 'Logotipo oficial Constructora (SVG blanco/negro)',
      engravingDesignImage: '',
      engravingNotes: 'Lote de 12 piezas para equipo de obra. Empacar con su pajita y cepillo.',
    },
  ]

  const totals1 = calculateQuoteTotals({
    items: sampleItemsOrder1,
    applyVolumeDiscount: true,
    volumeTiers: DEFAULT_VOLUME_TIERS,
    extraDiscountPercent: 0,
    includeIva: false,
    depositAmount: 500,
  })

  const totals2 = calculateQuoteTotals({
    items: sampleItemsOrder2,
    applyVolumeDiscount: true,
    volumeTiers: DEFAULT_VOLUME_TIERS,
    extraDiscountPercent: 0,
    includeIva: true,
    depositAmount: 2500,
  })

  const orders = [
    {
      id: 'ord_demo_1',
      folio: `TL-${now.getFullYear()}-001`,
      sectionId: 'termo-laser',
      clientId: 'cli_demo_1',
      status: 'en-grabado',
      items: sampleItemsOrder1,
      applyVolumeDiscount: true,
      extraDiscountPercent: 0,
      includeIva: false,
      depositAmount: 500,
      deliveryDate: new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      generalNotes: 'Regalo personalizado. Confirmar foto del resultado antes de entregar.',
      totals: totals1,
      createdAt: yesterday.toISOString(),
      updatedAt: now.toISOString(),
    },
    {
      id: 'ord_demo_2',
      folio: `TL-${now.getFullYear()}-002`,
      sectionId: 'termo-laser',
      clientId: 'cli_demo_2',
      status: 'cotizado',
      items: sampleItemsOrder2,
      applyVolumeDiscount: true,
      extraDiscountPercent: 0,
      includeIva: true,
      depositAmount: 2500,
      deliveryDate: new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      generalNotes: 'Cotización corporativa con factura (IVA 16% incluido) y descuento mayoreo.',
      totals: totals2,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    },
  ]

  return {
    version: 1,
    business: DEFAULT_BUSINESS_PROFILE,
    tumblers: DEFAULT_TUMBLERS,
    engravingTypes: DEFAULT_ENGRAVING_TYPES,
    volumeTiers: DEFAULT_VOLUME_TIERS,
    clients,
    orders,
  }
}

export function loadStore() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      const seed = buildSeedState()
      saveStore(seed)
      return seed
    }
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') {
      return buildSeedState()
    }
    const mergedTumblers =
      Array.isArray(parsed.tumblers) && parsed.tumblers.length > 0
        ? parsed.tumblers.map((t) => {
            const def = DEFAULT_TUMBLERS.find((d) => d.id === t.id)
            const merged = def ? { ...def, ...t } : t
            return {
              ...merged,
              colorZone: def?.colorZone || merged.colorZone,
              cylinder360: def?.cylinder360 || merged.cylinder360,
              image: assetUrl(merged.image || def?.image || ''),
              studioImage: assetUrl(merged.studioImage || def?.studioImage || merged.image || ''),
            }
          })
        : DEFAULT_TUMBLERS

    const mergedBusiness = {
      ...DEFAULT_BUSINESS_PROFILE,
      ...(parsed.business || {}),
    }
    if (!mergedBusiness.name || mergedBusiness.name === 'Impresión 3D & Láser') {
      mergedBusiness.name = DEFAULT_BUSINESS_PROFILE.name
    }
    if (!mergedBusiness.bankHolder) mergedBusiness.bankHolder = DEFAULT_BUSINESS_PROFILE.bankHolder
    if (!mergedBusiness.bankClabe) mergedBusiness.bankClabe = DEFAULT_BUSINESS_PROFILE.bankClabe
    if (!mergedBusiness.bankName) mergedBusiness.bankName = DEFAULT_BUSINESS_PROFILE.bankName
    if (!mergedBusiness.preparedBy) mergedBusiness.preparedBy = DEFAULT_BUSINESS_PROFILE.preparedBy
    if (!mergedBusiness.publicUrl) mergedBusiness.publicUrl = DEFAULT_BUSINESS_PROFILE.publicUrl
    mergedBusiness.bankCardImage = assetUrl(
      mergedBusiness.bankCardImage || DEFAULT_BUSINESS_PROFILE.bankCardImage,
    )

    const normalizedOrders = Array.isArray(parsed.orders)
      ? parsed.orders.map((ord) => ({
          ...ord,
          projectMeta: ord.projectMeta || ord.totals?.projectMeta || null,
          paymentLink: ord.paymentLink || ord.totals?.paymentLink || '',
          requestedDeposit: Number(ord.requestedDeposit ?? ord.totals?.requestedDeposit ?? 0) || 0,
          items: Array.isArray(ord.items)
            ? ord.items.map((it) => ({
                ...it,
                tumblerImage: it.tumblerImage ? assetUrl(it.tumblerImage) : it.tumblerImage,
              }))
            : [],
        }))
      : []

    return {
      version: 1,
      business: mergedBusiness,
      tumblers: mergedTumblers,
      engravingTypes:
        Array.isArray(parsed.engravingTypes) && parsed.engravingTypes.length > 0
          ? parsed.engravingTypes
          : DEFAULT_ENGRAVING_TYPES,
      volumeTiers:
        Array.isArray(parsed.volumeTiers) && parsed.volumeTiers.length > 0
          ? parsed.volumeTiers
          : DEFAULT_VOLUME_TIERS,
      clients: Array.isArray(parsed.clients) ? parsed.clients : [],
      orders: normalizedOrders,
    }
  } catch {
    return buildSeedState()
  }
}

export function saveStore(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    return true
  } catch (error) {
    console.error('Error guardando datos locales:', error)
    return false
  }
}

export function resetCatalogDefaults(currentState) {
  return {
    ...currentState,
    tumblers: DEFAULT_TUMBLERS,
    engravingTypes: DEFAULT_ENGRAVING_TYPES,
    volumeTiers: DEFAULT_VOLUME_TIERS,
  }
}

export function exportStoreJson(state) {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `impresion3d-lasser-respaldo-${new Date().toISOString().slice(0, 10)}.json`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
