import { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  ArrowUp,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Download,
  FileText,
  Home,
  Layers,
  LayoutDashboard,
  MapPin,
  Maximize2,
  Menu,
  MessageCircle,
  Plus,
  Quote,
  Search,
  Send,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Truck,
  X,
} from 'lucide-react'
import BrandLogo from './BrandLogo'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import {
  BRAND_STATS,
  CATEGORIES_3D,
  DELIVERY_ZONES,
  DOWNLOADABLE_CATALOGS,
  GUARANTEES,
  PRODUCTS_3D,
  TESTIMONIALS,
} from '../data/products3d'
import {
  FAQ_ITEMS,
  HOW_IT_WORKS_STEPS,
  SHOWCASE_PROPOSALS,
  WHY_LASER_POINTS,
} from '../data/storefront'
import { getTumblerColors, isDefaultBlackColor } from '../data/catalog'
import { assetUrl } from '../lib/assets'
import { buildWhatsAppDirectUrl, formatMXN } from '../lib/pricing'
import { createId } from '../lib/storage'
import CatalogPdfViewerModal from './CatalogPdfViewerModal'
import ColoredTumblerImage from './ColoredTumblerImage'
import Laser360Studio from './Laser360Studio'
import Product3DCustomizerDialog from './Product3DCustomizerDialog'
import ProductCustomizerDialog from './ProductCustomizerDialog'
import TumblerColorPicker from './TumblerColorPicker'
import {
  PwaInstallGuideDialog,
  PwaMobileInstallBanner,
  PwaOfflineBanner,
  PwaUpdateBanner,
  usePwaInstall,
} from './PwaInstallControl'

const STORE_NAV_LINKS = [
  { href: '#catalogo-termos', id: 'catalogo-termos', label: 'Termos 360°' },
  { href: '#impresion-3d', id: 'impresion-3d', label: 'Impresión 3D' },
  { href: '#catalogos-pdf', id: 'catalogos-pdf', label: 'Catálogos PDF' },
  { href: '#envios', id: 'envios', label: 'Envíos' },
  { href: '#faq', id: 'faq', label: 'Preguntas' },
  { href: '#cotizar-proyecto', id: 'cotizar-proyecto', label: 'Cotizar' },
]

const LEAD_SERVICE_OPTIONS = [
  { value: 'Termos Grabado Láser 360°', label: 'Termos Grabado Láser 360°' },
  { value: 'Mayoreo / Regalos Corporativos', label: 'Mayoreo / Regalos Corporativos' },
  { value: 'Impresión 3D a Medida', label: 'Impresión 3D a Medida (Maquetas / Prototipos / Piezas)' },
  { value: 'Llaveros o Tarjetas NFC 3D', label: 'Llaveros o Tarjetas NFC 3D' },
  { value: 'Otros Grabados Láser', label: 'Otros Grabados Láser' },
]

export default function StorefrontView({
  tumblers,
  engravingTypes,
  volumeTiers,
  business,
  cartCount,
  activeOrdersCount,
  onAddToCart,
  onOpenCart,
  onOpenAdmin,
  onOpenImageLightbox,
  onRegisterLead,
}) {
  const [heroModelId, setHeroModelId] = useState(tumblers[0]?.id || 'owala-32oz-vvd')
  const [cardViewMode, setCardViewMode] = useState({})
  const [cardColors, setCardColors] = useState({})
  const [selected3DCategory, setSelected3DCategory] = useState('all')
  const [globalSearch, setGlobalSearch] = useState('')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [openFaqIndex, setOpenFaqIndex] = useState(0)
  const [activeCatalogModal, setActiveCatalogModal] = useState(null)
  const [activeSectionId, setActiveSectionId] = useState('inicio')
  const [showScrollTop, setShowScrollTop] = useState(false)

  const pwa = usePwaInstall()

  const [leadForm, setLeadForm] = useState({
    name: '',
    phone: '',
    email: '',
    service: LEAD_SERVICE_OPTIONS[0].value,
    details: '',
  })
  const [leadSubmitted, setLeadSubmitted] = useState(false)

  const [customizerState, setCustomizerState] = useState({
    open: false,
    tumbler: null,
    initialQuantity: 1,
    initialColor: null,
    initialProposal360: null,
  })
  const [product3DModal, setProduct3DModal] = useState({
    open: false,
    product: null,
  })
  const [studioModalState, setStudioModalState] = useState({
    open: false,
    tumblerId: '',
    designImage: '',
    designName: '',
  })

  useEffect(() => {
    const sectionIds = ['inicio', ...STORE_NAV_LINKS.map((l) => l.id)]
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 520)
      const scrollPos = window.scrollY + 180
      let current = 'inicio'
      for (const id of sectionIds) {
        const el = document.getElementById(id)
        if (el && el.offsetTop <= scrollPos) {
          current = id
        }
      }
      setActiveSectionId(current)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const activeHeroProposal =
    SHOWCASE_PROPOSALS[heroModelId] || SHOWCASE_PROPOSALS['owala-32oz-vvd']

  const searchQuery = globalSearch.trim().toLowerCase()

  const filteredTumblers = useMemo(() => {
    if (!searchQuery) return tumblers
    return tumblers.filter((t) =>
      [t.name, t.fullName, t.brand, t.color, t.capacity, 'termo', 'laser', '360']
        .filter(Boolean)
        .some((field) => field.toLowerCase().includes(searchQuery)),
    )
  }, [tumblers, searchQuery])

  const filtered3DProducts = useMemo(() => {
    return PRODUCTS_3D.filter((p) => {
      if (selected3DCategory !== 'all' && p.category !== selected3DCategory) return false
      if (!searchQuery) return true
      return [p.name, p.short, p.description, p.material, p.category]
        .filter(Boolean)
        .some((field) => field.toLowerCase().includes(searchQuery))
    })
  }, [selected3DCategory, searchQuery])

  const totalSearchMatches = filteredTumblers.length + filtered3DProducts.length

  const openWhatsAppInquiry = (message) => {
    const url = buildWhatsAppDirectUrl(business?.phone, message)
    window.open(
      url || `https://wa.me/?text=${encodeURIComponent(message)}`,
      '_blank',
      'noopener,noreferrer',
    )
  }

  const getSelectedColorForTumbler = (tumbler) => {
    if (!tumbler) return null
    return cardColors[tumbler.id] || getTumblerColors(tumbler)[0]
  }

  const handleOpenCustomizer = (
    tumbler,
    initialQuantity = 1,
    initialProposal360 = null,
    explicitColor = null,
  ) => {
    setCustomizerState({
      open: true,
      tumbler,
      initialQuantity,
      initialColor: explicitColor || getSelectedColorForTumbler(tumbler),
      initialProposal360,
    })
  }

  const handleQuickAddTumbler = (tumbler) => {
    const defaultEngraving =
      engravingTypes.find((e) => e.id === '360-incluido') ||
      engravingTypes.find((e) => e.id === '360') ||
      engravingTypes[0]
    const chosenColor = getSelectedColorForTumbler(tumbler)
    const colorHex = chosenColor?.hex || '#181a1f'
    onAddToCart?.({
      id: createId('item'),
      tumblerId: tumbler.id,
      tumblerName: tumbler.name,
      tumblerColor: chosenColor?.name || tumbler.color,
      tumblerColorId: chosenColor?.id || 'negro',
      tumblerColorHex: colorHex,
      tumblerImage: !isDefaultBlackColor(colorHex)
        ? tumbler.studioImage || tumbler.image
        : tumbler.image,
      unitTumblerPrice: Number(tumbler.basePrice) || 0,
      quantity: 1,
      hasLaserEngraving: true,
      engravingTypeId: defaultEngraving?.id || '360-incluido',
      engravingTypeLabel: defaultEngraving?.label || 'Grabado 360° Envolvente',
      unitEngravingPrice: Number(defaultEngraving?.price ?? 0),
      engravingText: '',
      engravingFont: 'modern',
      engravingPosition: 'envolvente-360',
      engravingDimensions: '360° completo',
      engravingDesignImage: '',
      engravingDesignName: 'Diseño a definir por WhatsApp',
      proposal360Image: '',
      engravingNotes: 'Agregado rápido desde tienda online.',
    })
  }

  const handleSubmitLead = (event) => {
    event.preventDefault()
    if (!leadForm.name.trim() || !leadForm.phone.trim()) return

    onRegisterLead?.({
      name: leadForm.name.trim(),
      phone: leadForm.phone.trim(),
      email: leadForm.email.trim(),
      service: leadForm.service,
      details: leadForm.details.trim(),
    })

    const msg = [
      `Hola ${business?.preparedBy || 'Ing. Juan Pablo Barajas'} 👋`,
      '',
      `Soy *${leadForm.name.trim()}* y solicito cotización en *${business?.name || 'Ingeniebros 3D'}*:`,
      `• Servicio: *${leadForm.service}*`,
      leadForm.details.trim() ? `• Detalles: ${leadForm.details.trim()}` : '',
      '',
      'Quedo atento a tu respuesta 🙌',
    ]
      .filter(Boolean)
      .join('\n')

    setLeadSubmitted(true)
    openWhatsAppInquiry(msg)
    setLeadForm({
      name: '',
      phone: '',
      email: '',
      service: LEAD_SERVICE_OPTIONS[0].value,
      details: '',
    })
    window.setTimeout(() => setLeadSubmitted(false), 5000)
  }

  return (
    <div className="min-h-screen pb-20 text-slate-100 lg:pb-0">
      <a
        href="#contenido-principal"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-amber-500 focus:px-4 focus:py-2 focus:text-xs focus:font-extrabold focus:text-slate-950"
      >
        Ir al contenido principal
      </a>

      <PwaOfflineBanner isOnline={pwa.isOnline} />
      <PwaUpdateBanner
        updateAvailable={pwa.updateAvailable}
        onUpdate={pwa.applyUpdate}
      />

      {/* Barra superior de Tienda Online (ancho fluido) */}
      <header className="safe-pt sticky top-0 z-30 border-b border-white/[0.07] bg-[#070b14]/90 backdrop-blur-xl">
        <div className="page-shell flex items-center justify-between gap-3 py-3.5">
          <a href="#inicio" className="flex min-w-0 items-center gap-3" aria-label="Inicio Ingeniebros 3D">
            <BrandLogo className="h-10 w-10 shrink-0 drop-shadow-[0_6px_14px_rgba(245,158,11,0.2)]" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-display truncate text-base font-extrabold tracking-tight text-white">
                  {business?.name || 'Ingeniebros 3D'}
                </span>
                <Badge className="hidden text-[10px] uppercase tracking-wider sm:inline-flex">
                  Tienda Oficial
                </Badge>
              </div>
              <p className="truncate text-[11px] text-slate-400">
                Grabado Láser 360° · Impresión 3D y Fabricación Digital
              </p>
            </div>
          </a>

          <nav
            aria-label="Navegación principal"
            className="hidden items-center gap-1 rounded-full border border-white/[0.07] bg-slate-950/60 p-1 text-xs font-semibold text-slate-300 lg:flex"
          >
            {STORE_NAV_LINKS.map((link) => {
              const isActive = activeSectionId === link.id
              return (
                <a
                  key={link.href}
                  href={link.href}
                  className={`rounded-full px-3.5 py-1.5 transition ${
                    isActive
                      ? 'bg-amber-500/18 text-amber-300'
                      : 'text-slate-300 hover:bg-white/[0.05] hover:text-white'
                  }`}
                >
                  {link.label}
                </a>
              )
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            {!pwa.isInstalled && (
              <Button
                variant="amberSoft"
                size="sm"
                onClick={pwa.triggerInstall}
                title="Instalar Ingeniebros 3D como aplicación (PWA)"
                className="inline-flex px-2.5 md:px-3"
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Instalar App</span>
              </Button>
            )}

            <Button variant="secondary" size="sm" onClick={onOpenCart} className="relative">
              <ShoppingBag className="h-4 w-4 text-amber-400" />
              <span className="hidden sm:inline">Carrito</span>
              {cartCount > 0 && (
                <span className="rounded-full bg-amber-500 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-slate-950">
                  {cartCount}
                </span>
              )}
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={onOpenAdmin}
              title="Entrar al panel interno de clientes, cotizador y pedidos"
              className="hidden sm:inline-flex"
            >
              <LayoutDashboard className="h-3.5 w-3.5 text-slate-300" />
              <span className="hidden xl:inline">Panel Admin</span>
              {activeOrdersCount > 0 && (
                <span className="rounded-full bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                  {activeOrdersCount}
                </span>
              )}
            </Button>

            <Button
              variant="outline"
              size="icon-sm"
              className="lg:hidden"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        {/* Menú desplegable móvil */}
        {mobileMenuOpen && (
          <nav
            aria-label="Navegación móvil"
            className="animate-fade-up border-t border-white/[0.08] bg-[#070b14]/98 px-4 py-4 lg:hidden"
          >
            <div className="grid grid-cols-2 gap-2">
              {STORE_NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl border border-white/[0.07] bg-slate-900/70 px-3.5 py-2.5 text-xs font-bold text-slate-200 hover:border-amber-400/40 hover:text-amber-300"
                >
                  {link.label}
                </a>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2 border-t border-white/[0.07] pt-3">
              {!pwa.isInstalled && (
                <Button
                  variant="amberSoft"
                  size="sm"
                  className="flex-1"
                  onClick={() => {
                    setMobileMenuOpen(false)
                    pwa.triggerInstall()
                  }}
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  Instalar App (PWA)
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => {
                  setMobileMenuOpen(false)
                  onOpenAdmin()
                }}
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                Panel Admin
              </Button>
            </div>
          </nav>
        )}
      </header>

      <main id="contenido-principal">
        {/* 1. HERO PROMOCIONAL UNIFICADO (APROVECHA EL ANCHO COMPLETO) */}
        <section
          id="inicio"
          aria-labelledby="hero-title"
          className="page-shell scroll-mt-24 pt-10 pb-12 lg:pt-14 lg:pb-16"
        >
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10 xl:gap-12">
            <div className="space-y-6 lg:col-span-5">
              <Badge className="px-3.5 py-1 text-xs">
                <Sparkles className="h-3.5 w-3.5" />
                Grabado Láser 360° Acero Plata · Impresión 3D en México
              </Badge>

              <h1
                id="hero-title"
                className="font-display text-4xl leading-[1.06] font-extrabold tracking-tight text-white sm:text-5xl xl:text-[3.4rem]"
              >
                Termos{' '}
                <span className="bg-gradient-to-r from-amber-300 via-amber-400 to-orange-500 bg-clip-text text-transparent">
                  grabados 360° en láser
                </span>{' '}
                e Impresión 3D a tu medida.
              </h1>

              <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
                En <strong className="text-white">{business?.name || 'Ingeniebros 3D'}</strong>{' '}
                personalizamos termos{' '}
                <strong className="text-slate-100">Owala FreeSip 32oz</strong> y{' '}
                <strong className="text-slate-100">MEWAY 20oz</strong> revelando el acero inoxidable
                color plata permanente, además de fabricar{' '}
                <strong className="text-slate-100">
                  maquetas, llaveros 3D, tarjetas NFC, cosplay, prototipos e ingeniería
                </strong>{' '}
                con envíos a todo México.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <a href="#catalogo-termos">
                  <Button size="lg">
                    Personalizar Termo 360°
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </a>
                <a href="#impresion-3d">
                  <Button variant="secondary" size="lg">
                    <Layers className="h-4 w-4 text-amber-400" />
                    Ver Impresión 3D
                  </Button>
                </a>
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() =>
                    setStudioModalState({
                      open: true,
                      tumblerId: heroModelId,
                      designImage: '',
                      designName: '',
                    })
                  }
                >
                  <Sparkles className="h-4 w-4 text-amber-400" />
                  Simulador 360°
                </Button>
              </div>

              <div className="grid grid-cols-3 gap-3 pt-1 text-xs">
                {BRAND_STATS.map((st) => (
                  <div key={st.label} className="studio-well rounded-2xl p-3.5 sm:p-4">
                    <p className="font-display text-lg font-extrabold text-amber-400 sm:text-xl">
                      {st.value}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-400 sm:text-xs">{st.label}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Showcase interactivo 4 vistas Nano Banana (ocupa 7 columnas en escritorio) */}
            <div className="lg:col-span-7">
              <Card className="overflow-hidden p-4 sm:p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
                  <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                    Propuesta real · 4 Vistas 360° Acero Plata
                  </span>
                  <div className="flex gap-1 rounded-xl border border-white/[0.08] bg-slate-950/90 p-0.5">
                    {tumblers.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setHeroModelId(t.id)}
                        className={`rounded-lg px-3 py-1 text-[11px] font-bold transition ${
                          heroModelId === t.id
                            ? 'bg-amber-500 text-slate-950'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {t.brand === 'Owala' ? 'Owala 32oz · $850' : 'MEWAY 20oz · $280'}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onOpenImageLightbox?.({
                      image: activeHeroProposal.image,
                      title: activeHeroProposal.title,
                      downloadName: `${heroModelId}-ejemplo-360.jpg`,
                    })
                  }
                  className="group relative block w-full overflow-hidden rounded-xl bg-[#ddd7cf]"
                >
                  <img
                    src={activeHeroProposal.image}
                    alt={`${activeHeroProposal.title} — Ingeniebros 3D`}
                    width={1280}
                    height={720}
                    className="block h-auto w-full transition duration-300 group-hover:scale-[1.015]"
                  />
                  <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-slate-950/85 px-3 py-1 text-[11px] font-bold text-amber-300 backdrop-blur">
                    <Maximize2 className="h-3.5 w-3.5" />
                    Ampliar 4 vistas
                  </span>
                </button>

                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 px-1">
                  <div>
                    <p className="text-sm font-bold text-white">{activeHeroProposal.title}</p>
                    <p className="mt-0.5 text-xs text-slate-400">{activeHeroProposal.subtitle}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="amberSoft"
                    onClick={() => {
                      const activeT = tumblers.find((t) => t.id === heroModelId) || tumblers[0]
                      if (activeT) handleOpenCustomizer(activeT, 1, null)
                    }}
                  >
                    Personalizar este modelo
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </Card>
            </div>
          </div>

          {/* Buscador rápido unificado con resultados instantáneos */}
          <div className="mt-10 space-y-5">
            <Card className="p-4 sm:p-5">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    value={globalSearch}
                    onChange={(e) => setGlobalSearch(e.target.value)}
                    placeholder="Buscar en toda la tienda: Owala, MEWAY, llaveros, tarjetas NFC, maquetas, cosplay..."
                    aria-label="Buscar productos en la tienda Ingeniebros 3D"
                    className="h-11 pl-10 pr-10"
                  />
                  {globalSearch && (
                    <button
                      type="button"
                      onClick={() => setGlobalSearch('')}
                      aria-label="Limpiar búsqueda"
                      className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-white"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="text-slate-400">Populares:</span>
                  {['Owala', 'MEWAY', 'Llaveros', 'NFC', 'Maquetas', 'Cosplay'].map((term) => {
                    const activeChip = searchQuery === term.toLowerCase()
                    return (
                      <button
                        key={term}
                        type="button"
                        onClick={() => setGlobalSearch(activeChip ? '' : term)}
                        className={`rounded-full border px-3 py-1 font-semibold transition ${
                          activeChip
                            ? 'border-amber-400 bg-amber-500 text-slate-950'
                            : 'border-white/10 bg-slate-900 text-slate-300 hover:border-amber-400/50 hover:text-amber-300'
                        }`}
                      >
                        {term}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Bandeja de resultados instantáneos para el usuario final */}
              {searchQuery && (
                <div className="animate-fade-up mt-4 border-t border-white/[0.08] pt-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-300">
                      {totalSearchMatches > 0 ? (
                        <>
                          Encontramos <strong className="text-amber-300">{totalSearchMatches}</strong>{' '}
                          resultado(s) para “{globalSearch}”
                        </>
                      ) : (
                        <>No hay coincidencias exactas para “{globalSearch}”</>
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => setGlobalSearch('')}
                      className="text-xs font-bold text-amber-300 hover:underline"
                    >
                      Limpiar filtro
                    </button>
                  </div>

                  {totalSearchMatches > 0 && (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                      {filteredTumblers.map((t) => (
                        <div
                          key={`sr-t-${t.id}`}
                          className="studio-well flex items-center gap-3 rounded-xl p-2.5"
                        >
                          <img
                            src={t.studioImage || t.image}
                            alt={t.name}
                            className="h-12 w-12 shrink-0 rounded-lg bg-[#e7e2dc] object-contain p-1"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-bold text-white">{t.name}</p>
                            <p className="font-mono text-[11px] font-bold text-amber-300">
                              {formatMXN(t.basePrice)} · 360° incluido
                            </p>
                          </div>
                          <Button
                            size="sm"
                            variant="amberSoft"
                            onClick={() => handleOpenCustomizer(t, 1, null)}
                          >
                            Elegir
                          </Button>
                        </div>
                      ))}

                      {filtered3DProducts.map((p) => (
                        <div
                          key={`sr-3d-${p.id}`}
                          className="studio-well flex items-center gap-3 rounded-xl p-2.5"
                        >
                          <img
                            src={p.image}
                            alt={p.name}
                            className="h-12 w-12 shrink-0 rounded-lg object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-bold text-white">{p.name}</p>
                            <p className="font-mono text-[11px] font-bold text-amber-300">
                              {p.priceLabel}
                            </p>
                          </div>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => setProduct3DModal({ open: true, product: p })}
                          >
                            Cotizar
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </Card>

            {/* 3 Pilares de diferenciación */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {WHY_LASER_POINTS.map((pt) => (
                <div key={pt.title} className="studio-well rounded-2xl p-5">
                  <h2 className="font-display text-sm font-extrabold text-amber-300">{pt.title}</h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{pt.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 2. CATÁLOGO E-COMMERCE DE TERMOS LÁSER 360° */}
        <section
          id="catalogo-termos"
          aria-labelledby="termos-heading"
          className="page-shell scroll-mt-24 py-12 lg:py-16"
        >
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <Badge className="mb-3">Línea Estrella · Grabado Láser 360°</Badge>
              <h2
                id="termos-heading"
                className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl"
              >
                Termos Personalizados en Acero Plata
              </h2>
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-400 sm:text-base">
                Todos incluyen diseño envolvente 360° desgastando la pintura negra para revelar el
                acero inoxidable plata. Agrega tu nombre o frase por solo{' '}
                <strong className="text-amber-300">
                  +{formatMXN(engravingTypes.find((e) => e.id === 'texto')?.price ?? 20)}
                </strong>
                .
              </p>
            </div>
          </div>

          {filteredTumblers.length === 0 ? (
            <Card className="p-8 text-center text-sm text-slate-400">
              No hay termos que coincidan con “{globalSearch}”.{' '}
              <button
                type="button"
                onClick={() => setGlobalSearch('')}
                className="font-bold text-amber-300 underline"
              >
                Ver todos los termos
              </button>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 xl:gap-8">
              {filteredTumblers.map((tumbler) => {
                const chosenColor = getSelectedColorForTumbler(tumbler)
                const isCustomColor = !isDefaultBlackColor(chosenColor?.hex)
                const mode = cardViewMode[tumbler.id] || (isCustomColor ? 'product' : '360')
                const proposal = SHOWCASE_PROPOSALS[tumbler.id]
                const showProposal360 = mode === '360' && proposal?.image

                return (
                  <Card key={tumbler.id} className="studio-card-hover overflow-hidden">
                    <div className="relative">
                      <div
                        className={`relative flex h-80 items-center justify-center overflow-hidden sm:h-[22rem] xl:h-[25rem] ${
                          showProposal360 ? 'bg-[#ddd7cf]' : 'product-stage'
                        }`}
                      >
                        {showProposal360 ? (
                          <img
                            src={proposal.image}
                            alt={`${tumbler.name} grabado láser 360 grados en acero plata`}
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <ColoredTumblerImage
                            tumbler={tumbler}
                            colorHex={chosenColor?.hex}
                            alt={`${tumbler.name} color ${chosenColor?.name || tumbler.color}`}
                            loading="lazy"
                            className="h-full w-full object-contain p-4"
                          />
                        )}
                      </div>

                      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                        <span className="rounded-full bg-slate-950/85 px-2.5 py-1 text-[11px] font-bold text-amber-300 backdrop-blur">
                          {tumbler.tier}
                        </span>
                        <span className="rounded-full bg-emerald-500/90 px-2.5 py-1 text-[11px] font-extrabold text-slate-950">
                          Grabado 360° incluido
                        </span>
                      </div>

                      {proposal && (
                        <div className="absolute right-3 bottom-3 flex gap-1 rounded-xl border border-white/15 bg-slate-950/85 p-1 backdrop-blur">
                          <button
                            type="button"
                            onClick={() =>
                              setCardViewMode((prev) => ({ ...prev, [tumbler.id]: '360' }))
                            }
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                              mode === '360' ? 'bg-amber-500 text-slate-950' : 'text-slate-300'
                            }`}
                          >
                            Ejemplo 360°
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setCardViewMode((prev) => ({ ...prev, [tumbler.id]: 'product' }))
                            }
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                              mode === 'product' ? 'bg-amber-500 text-slate-950' : 'text-slate-300'
                            }`}
                          >
                            Termo liso
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col justify-between gap-5 p-6 sm:p-7">
                      <div className="space-y-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="font-display text-xl font-extrabold text-white">
                              {tumbler.name}
                            </h3>
                            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-400">
                              <span>{tumbler.capacity}</span>
                              <span>·</span>
                              <span
                                className="inline-block h-2.5 w-2.5 rounded-full border border-white/30"
                                style={{ backgroundColor: chosenColor?.hex || '#181a1f' }}
                              />
                              <span className="font-semibold text-slate-200">
                                {chosenColor?.name || tumbler.color}
                              </span>
                            </p>
                          </div>
                          <div className="text-right tabular-nums">
                            <p className="font-display text-2xl font-extrabold text-amber-300">
                              {formatMXN(tumbler.basePrice)}
                            </p>
                            <p className="text-[11px] text-slate-400">MXN · incluye 360°</p>
                          </div>
                        </div>

                        <div className="studio-well rounded-xl p-3.5">
                          <TumblerColorPicker
                            tumbler={tumbler}
                            selectedColorId={chosenColor?.id}
                            selectedColorName={chosenColor?.name}
                            selectedColorHex={chosenColor?.hex}
                            compact
                            label="Elige el color del termo"
                            onSelectColor={(color) => {
                              setCardColors((prev) => ({ ...prev, [tumbler.id]: color }))
                              setCardViewMode((prev) => ({ ...prev, [tumbler.id]: 'product' }))
                            }}
                          />
                        </div>

                        <p className="text-xs leading-relaxed text-slate-300">{tumbler.fullName}</p>

                        <ul className="grid grid-cols-1 gap-1.5 text-xs text-slate-300 sm:grid-cols-2">
                          <li className="inline-flex items-center gap-1.5">
                            <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                            <span>{tumbler.material}</span>
                          </li>
                          <li className="inline-flex items-center gap-1.5">
                            <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                            <span>{tumbler.includes}</span>
                          </li>
                        </ul>

                        <div className="studio-well flex flex-wrap items-center gap-2 rounded-xl px-3.5 py-2.5 text-[11px] text-slate-300">
                          <span className="font-bold text-amber-300">Mayoreo:</span>
                          {volumeTiers.map((tier, i) => (
                            <span key={i} className="rounded-md bg-slate-900 px-2 py-0.5">
                              {tier.minQty}+ pzas{' '}
                              <strong className="text-emerald-400">-{tier.percent}%</strong>
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2.5">
                        <Button
                          size="lg"
                          className="flex-1"
                          onClick={() => handleOpenCustomizer(tumbler, 1, null)}
                        >
                          <ShoppingBag className="h-4 w-4" />
                          Personalizar y Agregar
                        </Button>
                        <Button
                          variant="amberSoft"
                          size="lg"
                          onClick={() => handleQuickAddTumbler(tumbler)}
                          title="Agregar directo al carrito con grabado 360° estándar"
                        >
                          <Plus className="h-4 w-4" />
                          Rápido
                        </Button>
                        <Button
                          variant="secondary"
                          size="lg"
                          onClick={() =>
                            setStudioModalState({
                              open: true,
                              tumblerId: tumbler.id,
                              colorId: chosenColor?.id || 'negro',
                              colorName: chosenColor?.name || tumbler.color,
                              colorHex: chosenColor?.hex || '#181a1f',
                              designImage: '',
                              designName: '',
                            })
                          }
                        >
                          <Sparkles className="h-4 w-4 text-amber-400" />
                          Simular 360°
                        </Button>
                      </div>
                    </div>
                  </Card>
                )
              })}
            </div>
          )}
        </section>

        {/* BANNER SIMULADOR 360° */}
        <section className="page-shell py-6">
          <Card className="overflow-hidden border-amber-500/25 bg-gradient-to-r from-slate-900 via-[#11192e] to-amber-950/30 p-7 sm:p-9 lg:p-10">
            <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
              <div className="max-w-3xl space-y-2.5">
                <Badge>Simulador Interactivo en Vivo</Badge>
                <h2 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                  ¿Ya tienes una imagen o logo? Míralo grabado en acero plata 360° ahora mismo
                </h2>
                <p className="text-sm leading-relaxed text-slate-300">
                  Sube tu diseño y proyectamos virtualmente el desgaste láser en las 4 vistas (
                  <strong>FRENTE · IZQUIERDA · REVERSO · DERECHA</strong>) listo para pasarlo
                  directo a tu carrito.
                </p>
              </div>
              <Button
                size="lg"
                onClick={() =>
                  setStudioModalState({
                    open: true,
                    tumblerId: tumblers[0]?.id || '',
                    designImage: '',
                    designName: '',
                  })
                }
              >
                <Sparkles className="h-4 w-4" />
                Abrir Simulador 360°
              </Button>
            </div>
          </Card>
        </section>

        {/* 3. CATÁLOGO COMPLETO DE IMPRESIÓN 3D (HASTA 4 COLUMNAS EN PANTALLAS ANCHAS) */}
        <section
          id="impresion-3d"
          aria-labelledby="impresion-3d-heading"
          className="page-shell scroll-mt-24 py-12 lg:py-16"
        >
          <div className="mb-8 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div>
              <Badge variant="info" className="mb-3">
                Impresión 3D y Diseño CAD
              </Badge>
              <h2
                id="impresion-3d-heading"
                className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl"
              >
                Catálogo de Productos Impresión 3D
              </h2>
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-400 sm:text-base">
                Configura cualquiera de nuestras 7 líneas de fabricación digital con color, tamaño y
                especificaciones, y agrégalo al mismo carrito o cotízalo directo por WhatsApp.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {CATEGORIES_3D.map((cat) => {
                const active = selected3DCategory === cat.slug
                return (
                  <button
                    key={cat.slug}
                    type="button"
                    onClick={() => setSelected3DCategory(cat.slug)}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                      active
                        ? 'border-amber-400 bg-amber-500 text-slate-950'
                        : 'border-white/10 bg-slate-900/80 text-slate-300 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    {cat.name}
                  </button>
                )
              })}
            </div>
          </div>

          {filtered3DProducts.length === 0 ? (
            <Card className="p-8 text-center text-sm text-slate-400">
              No encontramos piezas 3D con ese filtro.{' '}
              <button
                type="button"
                onClick={() => {
                  setSelected3DCategory('all')
                  setGlobalSearch('')
                }}
                className="font-bold text-amber-300 underline"
              >
                Mostrar todo el catálogo 3D
              </button>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filtered3DProducts.map((product) => (
                <Card key={product.id} className="studio-card-hover overflow-hidden">
                  <div className="relative h-52 overflow-hidden bg-slate-950">
                    <img
                      src={product.image}
                      alt={`${product.name} impreso en 3D por Ingeniebros 3D`}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-300 hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#090d16]/90 via-transparent to-transparent" />
                    <div className="absolute top-3 left-3 flex gap-1.5">
                      {product.badge && <Badge>{product.badge}</Badge>}
                      <span className="rounded-full border border-white/15 bg-slate-950/80 px-2.5 py-0.5 text-[10px] font-bold text-slate-200 backdrop-blur">
                        {product.material}
                      </span>
                    </div>
                    <div className="absolute right-3 bottom-3 rounded-lg bg-slate-950/85 px-2.5 py-1 font-mono text-xs font-extrabold text-amber-300 backdrop-blur">
                      {product.priceLabel}
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-lg font-extrabold text-white">
                          {product.name}
                        </h3>
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                          <Clock className="h-3 w-3 text-amber-400" />
                          {product.time}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-slate-300">{product.short}</p>

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {product.specs.map((sp) => (
                          <span
                            key={sp.label}
                            className="rounded-lg border border-white/[0.07] bg-slate-950/70 px-2 py-1 text-[10px] text-slate-300"
                          >
                            <span className="text-slate-500">{sp.label}:</span>{' '}
                            <strong className="text-slate-200">{sp.value}</strong>
                          </span>
                        ))}
                      </div>
                    </div>

                    <Button
                      variant="secondary"
                      className="w-full"
                      onClick={() => setProduct3DModal({ open: true, product })}
                    >
                      <Layers className="h-4 w-4 text-amber-400" />
                      Configurar y Agregar
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </section>

        {/* 4. CATÁLOGOS PDF CON VISOR INTEGRADO */}
        <section
          id="catalogos-pdf"
          aria-labelledby="catalogos-heading"
          className="page-shell scroll-mt-24 py-12"
        >
          <div className="mb-8">
            <Badge className="mb-3">Catálogos Oficiales PDF</Badge>
            <h2
              id="catalogos-heading"
              className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl"
            >
              Explora y Descarga Nuestros Catálogos 3D
            </h2>
            <p className="mt-2 max-w-3xl text-sm text-slate-400 sm:text-base">
              Visualiza cada catálogo directamente aquí sin perder tu carrito, o descárgalo en PDF.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {DOWNLOADABLE_CATALOGS.map((cat) => (
              <Card key={cat.id} className="studio-card-hover overflow-hidden">
                <div className="relative h-48 overflow-hidden bg-slate-950">
                  <img
                    src={cat.coverImage}
                    alt={`${cat.title} — Catálogo Ingeniebros 3D`}
                    loading="lazy"
                    className="h-full w-full object-cover opacity-80"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#090d16] via-[#090d16]/40 to-transparent" />
                  <Badge className="absolute top-3 left-3">
                    <FileText className="h-3 w-3" />
                    {cat.badge}
                  </Badge>
                </div>
                <div className="flex flex-1 flex-col justify-between gap-4 p-6">
                  <div>
                    <h3 className="font-display text-lg font-extrabold text-white">{cat.title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                      {cat.description}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="amberSoft"
                      size="sm"
                      className="flex-1"
                      onClick={() => setActiveCatalogModal(cat)}
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Ver catálogo aquí
                    </Button>
                    <a href={cat.file} download>
                      <Button variant="secondary" size="sm">
                        <Download className="h-3.5 w-3.5" />
                        PDF
                      </Button>
                    </a>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </section>

        {/* 5. TALLER, ENVÍOS Y GARANTÍAS */}
        <section
          id="envios"
          aria-labelledby="envios-heading"
          className="page-shell scroll-mt-24 py-12 lg:py-16"
        >
          <div className="mb-12 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <Card className="overflow-hidden p-3">
                <img
                  src={assetUrl('/images/workshop.png')}
                  alt="Taller de impresión 3D y grabado láser Ingeniebros 3D"
                  loading="lazy"
                  className="h-80 w-full rounded-xl object-cover"
                />
              </Card>
            </div>

            <div className="space-y-6 lg:col-span-7">
              <div>
                <Badge className="mb-3">Nuestro Proceso</Badge>
                <h2
                  id="envios-heading"
                  className="font-display text-3xl font-extrabold text-white sm:text-4xl"
                >
                  Del diseño digital a tus manos en 3 pasos
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {HOW_IT_WORKS_STEPS.map((st) => (
                  <div key={st.step} className="studio-well rounded-2xl p-5">
                    <span className="font-mono text-2xl font-extrabold text-amber-400">
                      {st.step}
                    </span>
                    <h3 className="font-display mt-2.5 text-sm font-extrabold text-white">
                      {st.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                      {st.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mb-10">
            <div className="mb-5 flex items-center gap-2">
              <Truck className="h-5 w-5 text-amber-400" />
              <h3 className="font-display text-2xl font-extrabold text-white">
                Zonas de Entrega y Envíos en México
              </h3>
            </div>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {DELIVERY_ZONES.map((zone) => (
                <Card key={zone.id} className="p-6">
                  <div className="flex items-center justify-between gap-2">
                    <MapPin className="h-4 w-4 text-amber-400" />
                    <Badge variant="success">{zone.cost}</Badge>
                  </div>
                  <h4 className="font-display mt-3 text-base font-extrabold text-white">
                    {zone.name}
                  </h4>
                  <p className="mt-1 text-xs text-slate-400">{zone.detail}</p>
                  <p className="mt-3 font-mono text-[11px] font-bold text-amber-300">
                    Tiempo estimado: {zone.time}
                  </p>
                </Card>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {GUARANTEES.map((g) => (
              <div key={g.title} className="studio-well rounded-2xl p-5">
                <div className="inline-flex items-center gap-2 text-xs font-extrabold text-white">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  {g.title}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">{g.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 6. PREGUNTAS FRECUENTES (2 COLUMNAS EN ESCRITORIO) */}
        <section
          id="faq"
          aria-labelledby="faq-heading"
          className="page-shell scroll-mt-24 py-12"
        >
          <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <Badge className="mb-2">Resolvemos tus dudas</Badge>
              <h2
                id="faq-heading"
                className="font-display text-3xl font-extrabold text-white sm:text-4xl"
              >
                Preguntas Frecuentes
              </h2>
            </div>
            <p className="text-xs text-slate-400">
              ¿Otra duda? Escríbenos por WhatsApp y respondemos en minutos.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {FAQ_ITEMS.map((faq, idx) => {
              const isOpen = openFaqIndex === idx
              return (
                <Card key={faq.q} className="overflow-hidden self-start">
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                    aria-expanded={isOpen}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 px-6 py-4 text-left"
                  >
                    <span className="font-display text-sm font-bold text-white sm:text-base">
                      {faq.q}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-amber-400 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-white/[0.06] px-6 py-4 text-sm leading-relaxed text-slate-300">
                      {faq.a}
                    </div>
                  )}
                </Card>
              )
            })}
          </div>
        </section>

        {/* 7. TESTIMONIOS REALES */}
        <section aria-labelledby="testimonios-heading" className="page-shell py-10">
          <div className="mb-8">
            <Badge className="mb-2">Clientes Satisfechos</Badge>
            <h2
              id="testimonios-heading"
              className="font-display text-3xl font-extrabold text-white"
            >
              Lo que dicen de Ingeniebros 3D
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {TESTIMONIALS.map((t) => (
              <Card key={t.name} className="p-6 sm:p-7">
                <Quote className="mb-3 h-6 w-6 text-amber-400/60" />
                <p className="text-sm leading-relaxed text-slate-200">“{t.content}”</p>
                <div className="mt-5 border-t border-white/[0.08] pt-3">
                  <p className="text-sm font-bold text-white">{t.name}</p>
                  <p className="text-xs text-amber-300/80">{t.role}</p>
                </div>
              </Card>
            ))}
          </div>
        </section>

        {/* 8. FORMULARIO DIRECTO DE COTIZACIÓN / MAYOREO */}
        <section
          id="cotizar-proyecto"
          aria-labelledby="cotizar-heading"
          className="page-shell scroll-mt-24 py-12"
        >
          <Card className="p-7 sm:p-9 lg:p-11">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
              <div className="space-y-4 lg:col-span-5">
                <Badge variant="success">Cotización Directa · Respuesta en 24h</Badge>
                <h2
                  id="cotizar-heading"
                  className="font-display text-3xl font-extrabold text-white"
                >
                  ¿Tienes un proyecto especial o pedido por mayoreo?
                </h2>
                <p className="text-sm leading-relaxed text-slate-300">
                  Escríbenos los detalles de tu idea (lotes corporativos de termos Owala/MEWAY,
                  archivos STL, maquetas o piezas técnicas). Quedas registrado en nuestra carpeta de
                  clientes y abrimos WhatsApp directo con{' '}
                  <strong className="text-white">
                    {business?.preparedBy || 'Ing. Juan Pablo Barajas'}
                  </strong>
                  .
                </p>
                <ul className="space-y-2 pt-2 text-xs text-slate-300">
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-emerald-400" />
                    Descuentos automáticos de mayoreo (6+, 12+, 24+ piezas)
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-emerald-400" />
                    Cotización formal PDF con datos bancarios SPEI ({business?.bankName || 'Scotiabank'})
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-emerald-400" />
                    Propuesta visual 360° en 4 vistas antes de grabar
                  </li>
                </ul>
              </div>

              <form onSubmit={handleSubmitLead} className="space-y-4 lg:col-span-7">
                {leadSubmitted && (
                  <div className="flex items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/12 px-4 py-3 text-xs font-bold text-emerald-200">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    ¡Solicitud registrada! Abrimos WhatsApp para continuar tu cotización.
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="lead-name">Nombre completo *</Label>
                    <Input
                      id="lead-name"
                      required
                      value={leadForm.name}
                      onChange={(e) => setLeadForm({ ...leadForm, name: e.target.value })}
                      placeholder="Tu nombre"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="lead-phone">WhatsApp / Teléfono *</Label>
                    <Input
                      id="lead-phone"
                      type="tel"
                      required
                      value={leadForm.phone}
                      onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })}
                      placeholder="55 1234 5678"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="lead-email">Correo (opcional)</Label>
                    <Input
                      id="lead-email"
                      type="email"
                      value={leadForm.email}
                      onChange={(e) => setLeadForm({ ...leadForm, email: e.target.value })}
                      placeholder="correo@ejemplo.com"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>¿Qué deseas cotizar?</Label>
                    <Select
                      value={leadForm.service}
                      onValueChange={(val) => setLeadForm({ ...leadForm, service: val })}
                      options={LEAD_SERVICE_OPTIONS}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="lead-details">Cuéntanos tu idea, cantidad o medidas</Label>
                  <Textarea
                    id="lead-details"
                    rows={3}
                    value={leadForm.details}
                    onChange={(e) => setLeadForm({ ...leadForm, details: e.target.value })}
                    placeholder="Ej. Necesito 15 termos MEWAY grabados con el logo de mi empresa para el próximo viernes..."
                  />
                </div>

                <Button type="submit" size="lg" className="w-full sm:w-auto">
                  <Send className="h-4 w-4" />
                  Enviar solicitud por WhatsApp
                </Button>
              </form>
            </div>
          </Card>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="mt-10 border-t border-white/[0.07] bg-slate-950/75">
        <div className="page-shell flex flex-col items-center justify-between gap-4 py-8 text-xs text-slate-400 sm:flex-row">
          <div className="flex items-center gap-3.5">
            <BrandLogo className="h-10 w-10" />
            <div>
              <p className="font-display font-bold text-white">
                {business?.name || 'Ingeniebros 3D'}
              </p>
              <p>
                Atención: {business?.preparedBy || 'Ing. Juan Pablo Barajas'} · Ciudad de México,
                México
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5">
            {business?.phone && <span>WhatsApp: {business.phone}</span>}
            {business?.email && <span>{business.email}</span>}
            {!pwa.isInstalled && (
              <button
                type="button"
                onClick={pwa.triggerInstall}
                className="inline-flex items-center gap-1 font-semibold text-amber-300 hover:underline"
              >
                <Smartphone className="h-3.5 w-3.5" />
                Instalar App
              </button>
            )}
            <button
              type="button"
              onClick={onOpenAdmin}
              className="text-slate-400 underline-offset-4 hover:text-amber-300 hover:underline"
            >
              Acceso Panel Admin
            </button>
          </div>
        </div>
      </footer>

      {/* Acciones flotantes en escritorio (Subir + WhatsApp) */}
      <div className="fixed right-5 bottom-5 z-40 hidden flex-col items-end gap-2.5 lg:flex">
        {showScrollTop && (
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="Volver arriba"
            className="animate-fade-up flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-slate-900/90 text-slate-200 shadow-lg backdrop-blur transition hover:border-amber-400/50 hover:text-amber-300"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
        )}

        <button
          type="button"
          onClick={() =>
            openWhatsAppInquiry(
              `Hola ${business?.preparedBy || 'Ing. Juan Pablo Barajas'}, vengo de la página web de *${business?.name || 'Ingeniebros 3D'}* y me gustaría cotizar.`,
            )
          }
          aria-label="Contactar a Ingeniebros 3D por WhatsApp"
          className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500 px-4 py-3 text-xs font-extrabold text-slate-950 shadow-2xl shadow-emerald-500/30 transition hover:scale-105 hover:bg-emerald-400"
        >
          <MessageCircle className="h-4 w-4" />
          <span>WhatsApp</span>
        </button>
      </div>

      {/* Barra inferior fija estilo App Nativa / PWA en móvil */}
      <nav
        aria-label="Accesos rápidos móvil"
        className="safe-pb fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.08] bg-[#070b14]/95 px-2 pt-1.5 backdrop-blur-xl lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 gap-1">
          <a
            href="#inicio"
            className={`flex flex-col items-center justify-center rounded-xl py-1.5 text-[10px] font-bold ${
              activeSectionId === 'inicio' ? 'text-amber-300' : 'text-slate-400'
            }`}
          >
            <Home className="mb-0.5 h-4 w-4" />
            Inicio
          </a>
          <a
            href="#catalogo-termos"
            className={`flex flex-col items-center justify-center rounded-xl py-1.5 text-[10px] font-bold ${
              activeSectionId === 'catalogo-termos' ? 'text-amber-300' : 'text-slate-400'
            }`}
          >
            <Sparkles className="mb-0.5 h-4 w-4" />
            Termos
          </a>
          <a
            href="#impresion-3d"
            className={`flex flex-col items-center justify-center rounded-xl py-1.5 text-[10px] font-bold ${
              activeSectionId === 'impresion-3d' ? 'text-amber-300' : 'text-slate-400'
            }`}
          >
            <Layers className="mb-0.5 h-4 w-4" />
            3D
          </a>
          <button
            type="button"
            onClick={onOpenCart}
            className="relative flex flex-col items-center justify-center rounded-xl py-1.5 text-[10px] font-bold text-slate-300"
          >
            <ShoppingBag className="mb-0.5 h-4 w-4 text-amber-400" />
            Carrito
            {cartCount > 0 && (
              <span className="absolute top-0.5 right-3 rounded-full bg-amber-500 px-1.5 font-mono text-[9px] font-extrabold text-slate-950">
                {cartCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() =>
              openWhatsAppInquiry(
                `Hola ${business?.preparedBy || 'Ing. Juan Pablo Barajas'}, vengo de la app de *${business?.name || 'Ingeniebros 3D'}* y me gustaría cotizar.`,
              )
            }
            className="flex flex-col items-center justify-center rounded-xl py-1.5 text-[10px] font-bold text-emerald-400"
          >
            <MessageCircle className="mb-0.5 h-4 w-4" />
            WhatsApp
          </button>
        </div>
      </nav>

      {/* Banner flotante inteligente de instalación PWA en móvil */}
      <PwaMobileInstallBanner
        isInstalled={pwa.isInstalled}
        bannerDismissed={pwa.bannerDismissed}
        canNativeInstall={pwa.canNativeInstall}
        iosDevice={pwa.iosDevice}
        isMobile={pwa.isMobile}
        onInstall={pwa.triggerInstall}
        onDismiss={pwa.dismissBanner}
      />

      {/* Modales de la Tienda + Guía PWA */}
      <PwaInstallGuideDialog
        open={pwa.guideOpen}
        onClose={() => pwa.setGuideOpen(false)}
        iosDevice={pwa.iosDevice}
        iosSafari={pwa.iosSafari}
      />

      <ProductCustomizerDialog
        open={customizerState.open}
        tumbler={customizerState.tumbler}
        engravingTypes={engravingTypes}
        volumeTiers={volumeTiers}
        initialQuantity={customizerState.initialQuantity}
        initialColor={customizerState.initialColor}
        initialProposal360={customizerState.initialProposal360}
        onClose={() => setCustomizerState((prev) => ({ ...prev, open: false }))}
        onAddToCart={onAddToCart}
        onOpen360Studio={({ tumblerId, colorId, colorName, colorHex, designImage, designName }) => {
          setCustomizerState((prev) => ({ ...prev, open: false }))
          setStudioModalState({
            open: true,
            tumblerId,
            colorId,
            colorName,
            colorHex,
            designImage,
            designName,
          })
        }}
      />

      <Product3DCustomizerDialog
        open={product3DModal.open}
        product={product3DModal.product}
        business={business}
        onClose={() => setProduct3DModal({ open: false, product: null })}
        onAddToCart={onAddToCart}
      />

      <CatalogPdfViewerModal
        catalog={activeCatalogModal}
        business={business}
        onClose={() => setActiveCatalogModal(null)}
      />

      {studioModalState.open && (
        <Laser360Studio
          mode="modal"
          tumblers={tumblers}
          initialTumblerId={studioModalState.tumblerId}
          initialColorId={studioModalState.colorId}
          initialColorName={studioModalState.colorName}
          initialColorHex={studioModalState.colorHex}
          initialDesignImage={studioModalState.designImage}
          initialDesignName={studioModalState.designName}
          onClose={() => setStudioModalState((prev) => ({ ...prev, open: false }))}
          onAttachProposal={(proposalData) => {
            const matched =
              tumblers.find((t) => t.id === proposalData.tumblerId) || tumblers[0]
            setStudioModalState((prev) => ({ ...prev, open: false }))
            handleOpenCustomizer(matched, 1, proposalData)
          }}
        />
      )}
    </div>
  )
}
