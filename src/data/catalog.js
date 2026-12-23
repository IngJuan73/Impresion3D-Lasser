import { assetUrl } from '../lib/assets'

export const SERVICE_SECTIONS = [
  {
    id: 'termo-laser',
    name: 'Termo Grabado Láser',
    shortName: 'Termos Láser',
    badge: 'Apartado 1 · Activo',
    description: 'Cotización y pedidos de termos Owala 32oz y MEWAY 20oz con o sin grabado láser.',
    active: true,
  },
  {
    id: 'impresion-3d',
    name: 'Cotización Desglosada / Piezas 3D',
    shortName: 'Desglose / Piezas 3D',
    badge: 'Apartado 2 · Activo',
    description:
      'Cotización desglosada por pieza con costo, imagen, color, especificaciones, accesorios/componentes y vista de cómo se vería armada.',
    active: true,
  },
  {
    id: 'otros-laser',
    name: 'Otros Grabados Láser',
    shortName: 'Otros Láser',
    badge: 'Próximamente',
    description: 'Placas, madera, acrílico, llaveros y artículos promocionales personalizados.',
    active: false,
  },
]

export const BREAKDOWN_MATERIALS = [
  'PLA',
  'PLA+',
  'PLA Mate',
  'PLA Silk',
  'PETG',
  'ABS',
  'ASA',
  'TPU Flexible',
  'Resina',
  'Acrílico',
  'Madera / MDF',
  'Otro',
]

export const ACCESSORY_CATEGORIES = [
  'Tornillería / Herrajes',
  'Electrónica / LED',
  'Imanes',
  'Chip NFC',
  'Argollas / Cadenas',
  'Acabado / Pintura',
  'Adhesivo / Resina',
  'Empaque',
  'Componente',
]

export const ACCESSORY_UNITS = ['pza', 'par', 'juego', 'kit', 'metro', 'cm', 'ml', 'g']

export const QUICK_ACCESSORY_PRESETS = [
  { name: 'Tornillería M3 + Tuercas', category: 'Tornillería / Herrajes', unitLabel: 'juego', spec: 'Acero inoxidable' },
  { name: 'Imanes de Neodimio', category: 'Imanes', unitLabel: 'pza', spec: '8 × 3 mm' },
  { name: 'Tira / Módulo LED 5V USB', category: 'Electrónica / LED', unitLabel: 'kit', spec: 'Luz blanco cálido' },
  { name: 'Chip NFC NTAG215', category: 'Chip NFC', unitLabel: 'pza', spec: 'Programado y probado' },
  { name: 'Argolla + Cadena Llavero', category: 'Argollas / Cadenas', unitLabel: 'pza', spec: 'Acero cromado' },
  { name: 'Pegamento / Resina Epóxica', category: 'Adhesivo / Resina', unitLabel: 'pza', spec: 'Unión estructural' },
  { name: 'Lijado + Primer + Pintura', category: 'Acabado / Pintura', unitLabel: 'kit', spec: 'Acabado fino / barniz' },
  { name: 'Rodamientos / Baleros', category: 'Tornillería / Herrajes', unitLabel: 'pza', spec: '608ZZ estándar' },
]

export const DEFAULT_TUMBLER_COLORS = [
  { id: 'negro', name: 'Negro Mate', hex: '#181a1f', isDefault: true },
  { id: 'blanco', name: 'Blanco Perlado', hex: '#eef2f6', isLight: true },
  { id: 'azul-marino', name: 'Azul Marino', hex: '#1e3a5f' },
  { id: 'azul-cielo', name: 'Azul Cielo', hex: '#5b9bd5' },
  { id: 'rosa-pastel', name: 'Rosa Pastel', hex: '#e895b0' },
  { id: 'fucsia', name: 'Rosa Fucsia', hex: '#d9468f' },
  { id: 'lila', name: 'Lila / Lavanda', hex: '#9b82d6' },
  { id: 'rojo', name: 'Rojo Carmesí', hex: '#b91c1c' },
  { id: 'vino', name: 'Vino / Borgoña', hex: '#6b1d35' },
  { id: 'verde-militar', name: 'Verde Militar', hex: '#3f5e45' },
  { id: 'verde-menta', name: 'Verde Menta', hex: '#52b298' },
  { id: 'amarillo', name: 'Amarillo Mostaza', hex: '#d9a416' },
  { id: 'naranja', name: 'Naranja Coral', hex: '#dc5a24' },
  { id: 'gris-titanio', name: 'Gris Titanio', hex: '#5a6170' },
  { id: 'arena', name: 'Arena / Beige', hex: '#c2ab90' },
]

export const DEFAULT_TUMBLERS = [
  {
    id: 'owala-32oz-vvd',
    sku: 'TER-OWA-32-VVD',
    name: 'Owala FreeSip 32oz (946 ml)',
    fullName:
      'Owala FreeSip 32oz 946ml Termo Acero Inoxidable Vaso Térmico Color Very Very Dark',
    brand: 'Owala',
    tier: 'Original / Premium',
    capacity: '32 oz / 946 ml',
    color: 'Very Very Dark (Negro)',
    material: 'Acero inoxidable aislado de triple pared',
    includes: 'Tapa FreeSip con popote integrado y seguro abatible',
    image: assetUrl('/images/termos/owala-freesip-32oz-very-very-dark.png'),
    studioImage: assetUrl('/images/termos/owala-freesip-32oz-very-very-dark.png'),
    asymmetricLid: true,
    colorZone: { yStart: 0.045, yEnd: 0.945, maxLum: 145, multiToneLid: true },
    defaultColorId: 'negro',
    basePrice: 850,
    cost: 580,
    stock: 10,
    previewBox: { top: '43%', left: '49%', width: '28%', height: '34%' },
    cylinder360: {
      xLeftTop: 0.298,
      xRightTop: 0.664,
      xLeftBottom: 0.298,
      xRightBottom: 0.661,
      yTop: 0.34,
      yBottom: 0.875,
      bowPx: 8,
      shadowY: 0.935,
      shadowRx: 0.22,
    },
  },
  {
    id: 'meway-20oz-gen',
    sku: 'TER-MEW-20-NEG',
    name: 'MEWAY Genérico 20oz (597 ml)',
    fullName:
      'MEWAY Vaso de 597 ml 20 onzas con tapa y pajita, vaso de café de acero inoxidable de doble pared a granel, aislado al vacío, taza de café duradera con recubrimiento en polvo',
    brand: 'MEWAY (Genérico)',
    tier: 'Genérico / Granel',
    capacity: '20 oz / 597 ml',
    color: 'Negro Mate (Recubrimiento en polvo)',
    material: 'Acero inoxidable doble pared aislado al vacío',
    includes: 'Tapa transparente, pajita metálica y cepillo limpiador',
    image: assetUrl('/images/termos/meway-20oz-vaso-tapa-pajita.jpg'),
    studioImage: assetUrl('/images/termos/meway-20oz-studio-blank.jpg'),
    asymmetricLid: false,
    colorZone: { yStart: 0.325, yEnd: 0.875, maxLum: 112 },
    defaultColorId: 'negro',
    basePrice: 280,
    cost: 145,
    stock: 36,
    previewBox: { top: '59%', left: '50%', width: '32%', height: '36%' },
    cylinder360: {
      xLeftTop: 0.304,
      xRightTop: 0.698,
      xLeftBottom: 0.352,
      xRightBottom: 0.656,
      yTop: 0.36,
      yBottom: 0.838,
      bowPx: 10,
      shadowY: 0.922,
      shadowRx: 0.22,
    },
  },
]

export const DEFAULT_ENGRAVING_TYPES = [
  {
    id: '360-incluido',
    label: 'Grabado 360° Envolvente (Incluido)',
    description: 'Diseño envolvente 360° alrededor del termo incluido en el precio base.',
    price: 0,
  },
  {
    id: 'texto',
    label: 'Grabado 360° + Extra Texto / Nombre',
    description: 'Diseño 360° + nombre, iniciales o dedicatoria personalizada.',
    price: 20,
  },
  {
    id: 'logo',
    label: 'Logo / Imagen / Vector (1 cara)',
    description: 'Logotipo de empresa, escudo o ilustración en una cara del termo.',
    price: 0,
  },
  {
    id: 'combinado',
    label: 'Grabado Especial / Doble Cara',
    description: 'Diseño personalizado complejo o frente y vuelta con texto adicional.',
    price: 50,
  },
]

export const ENGRAVING_POSITIONS = [
  { id: 'frente-centrado', label: 'Frente centrado' },
  { id: 'vertical-lateral', label: 'Vertical (a lo largo del termo)' },
  { id: 'frente-vuelta', label: 'Frente y vuelta (ambos lados)' },
  { id: 'envolvente-360', label: '360° envolvente completo' },
]

export const ENGRAVING_FONTS = [
  { id: 'modern', label: 'Moderna Sans', className: 'font-laser-modern', sample: 'JUAN PÉREZ' },
  { id: 'elegant', label: 'Elegante Serif', className: 'font-laser-elegant', sample: 'Sofía M.' },
  { id: 'script', label: 'Cursiva / Firma', className: 'font-laser-script', sample: 'Valeria' },
  { id: 'bold', label: 'Industrial Bold', className: 'font-laser-bold', sample: 'INGENIEBROS 3D' },
]

export const DEFAULT_VOLUME_TIERS = [
  { minQty: 6, percent: 5, label: '6 a 11 pzas (5% desc.)' },
  { minQty: 12, percent: 10, label: '12 a 23 pzas (10% desc.)' },
  { minQty: 24, percent: 15, label: '24+ pzas (15% desc.)' },
]

export const ORDER_STATUSES = [
  {
    id: 'cotizado',
    label: 'Cotizado',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    dotClass: 'bg-sky-400',
  },
  {
    id: 'aprobado',
    label: 'Aprobado',
    badgeClass: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
    dotClass: 'bg-indigo-400',
  },
  {
    id: 'en-diseno',
    label: 'En diseño',
    badgeClass: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
    dotClass: 'bg-violet-400',
  },
  {
    id: 'en-grabado',
    label: 'En grabado láser',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    dotClass: 'bg-amber-400',
  },
  {
    id: 'listo',
    label: 'Listo para entrega',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    dotClass: 'bg-emerald-400',
  },
  {
    id: 'entregado',
    label: 'Entregado',
    badgeClass: 'bg-teal-500/15 text-teal-300 border-teal-500/30',
    dotClass: 'bg-teal-400',
  },
  {
    id: 'cancelado',
    label: 'Cancelado',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    dotClass: 'bg-rose-400',
  },
]

export const DEFAULT_BUSINESS_PROFILE = {
  name: 'Ingeniebros 3D',
  tagline: 'Impresión 3D y Grabado Láser Personalizado',
  phone: '',
  email: '',
  address: '',
  quoteValidityDays: 7,
  defaultDepositPercent: 50,
  preparedBy: 'Ing. Juan Pablo Barajas',
  publicUrl: 'https://inventa-sys.com/Ingeniebros3D/',
  showBankDetailsInQuote: true,
  enableBankBridge: true,
  bankHolder: 'Juan Pablo Dominguez Barajas',
  bankClabe: '044180256055880002',
  bankName: 'Scotiabank',
  cardPaymentUrl: '',
  cardPaymentProvider: 'Mercado Pago / Clip',
  bankCardImage: assetUrl('/images/datos-bancarios-ingeniebros3d.png'),
  footerNote:
    'Para iniciar producción de termos grabados en láser se requiere 50% de anticipo y aprobación previa del diseño.',
}

export function getStatusMeta(statusId) {
  return ORDER_STATUSES.find((s) => s.id === statusId) || ORDER_STATUSES[0]
}

export function getEngravingPositionLabel(positionId) {
  return ENGRAVING_POSITIONS.find((p) => p.id === positionId)?.label || positionId || 'Frente centrado'
}

export function getEngravingFontMeta(fontId) {
  return ENGRAVING_FONTS.find((f) => f.id === fontId) || ENGRAVING_FONTS[0]
}

export function getTumblerColors(tumbler) {
  const baseList =
    Array.isArray(tumbler?.availableColors) && tumbler.availableColors.length > 0
      ? tumbler.availableColors
      : DEFAULT_TUMBLER_COLORS

  return baseList.map((c) => {
    if (c.id === 'negro' && tumbler?.id === 'owala-32oz-vvd') {
      return { ...c, name: 'Very Very Dark (Negro)' }
    }
    return c
  })
}

export function getTumblerColorMeta(tumbler, colorIdOrName) {
  const colors = getTumblerColors(tumbler)
  if (!colorIdOrName) return colors[0]
  const needle = String(colorIdOrName).trim().toLowerCase()
  const matched = colors.find(
    (c) => c.id.toLowerCase() === needle || c.name.toLowerCase() === needle,
  )
  if (matched) return matched
  // Coincidencia parcial (ej. "Negro Mate (Recubrimiento en polvo)" -> negro)
  const partial = colors.find(
    (c) => needle.includes(c.id.toLowerCase()) || needle.includes(c.name.toLowerCase()),
  )
  if (partial) return partial
  return {
    id: 'custom',
    name: String(colorIdOrName).trim(),
    hex: '#181a1f',
    isCustom: true,
  }
}

export function getTumblerColorZone(tumblerOrId) {
  const id = typeof tumblerOrId === 'string' ? tumblerOrId : tumblerOrId?.id
  const def = DEFAULT_TUMBLERS.find((t) => t.id === id)
  if (def?.colorZone) {
    return def.colorZone
  }
  if (tumblerOrId && typeof tumblerOrId === 'object' && tumblerOrId.colorZone) {
    return tumblerOrId.colorZone
  }
  return { yStart: 0.25, yEnd: 0.94, maxLum: 120 }
}

export function isDefaultBlackColor(colorHex) {
  const hex = String(colorHex || '').trim().toLowerCase()
  return !hex || hex === '#181a1f' || hex === '#000000' || hex === '#111111'
}
