import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  Check,
  Copy,
  Flame,
  ImagePlus,
  Layers,
  MessageCircle,
  Minus,
  Pencil,
  Plus,
  Printer,
  Puzzle,
  Save,
  Sparkles,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import {
  ENGRAVING_FONTS,
  ENGRAVING_POSITIONS,
  ORDER_STATUSES,
  SERVICE_SECTIONS,
  getEngravingFontMeta,
  getEngravingPositionLabel,
  getTumblerColorMeta,
  getTumblerColors,
  isDefaultBlackColor,
} from '../data/catalog'
import {
  buildWhatsAppQuoteText,
  calculateItemTotals,
  calculateQuoteTotals,
  formatCleanDesignName,
  formatMXN,
  generateOrderFolio,
  getItemBreakdownLabels,
  getSummaryRowLabels,
} from '../lib/pricing'
import { shareQuotePdfViaWhatsApp } from '../lib/generateQuotePdf'
import { createId } from '../lib/storage'
import ColoredTumblerImage from './ColoredTumblerImage'
import TumblerColorPicker from './TumblerColorPicker'
import TumblerLaserPreview from './TumblerLaserPreview'
import Laser360Studio from './Laser360Studio'

function createBlankDraft(tumblers, engravingTypes, initialProposal360 = null) {
  const defaultTumbler =
    (initialProposal360?.tumblerId &&
      tumblers.find((t) => t.id === initialProposal360.tumblerId)) ||
    tumblers[0]
  const defaultColor = getTumblerColors(defaultTumbler)[0]
  const eng360 =
    engravingTypes.find((e) => e.id === '360-incluido') ||
    engravingTypes.find((e) => e.id === '360')
  const defaultEngraving = eng360 || engravingTypes[0]
  return {
    id: null,
    tumblerId: defaultTumbler?.id || '',
    tumblerColorId: initialProposal360?.tumblerColorId || defaultColor?.id || 'negro',
    tumblerColorName:
      initialProposal360?.tumblerColorName || defaultColor?.name || defaultTumbler?.color || 'Negro Mate',
    tumblerColorHex: initialProposal360?.tumblerColorHex || defaultColor?.hex || '#181a1f',
    quantity: 1,
    unitTumblerPrice: defaultTumbler?.basePrice ?? 0,
    hasLaserEngraving: true,
    engravingTypeId: defaultEngraving?.id || '360-incluido',
    unitEngravingPrice: defaultEngraving?.price ?? 0,
    engravingText: '',
    engravingFont: 'modern',
    engravingPosition: 'envolvente-360',
    engravingDimensions: '360° completo',
    engravingDesignName: initialProposal360?.designName || '',
    engravingDesignImage: initialProposal360?.sourceDesignImage || '',
    proposal360Image: initialProposal360?.proposal360Image || '',
    engravingNotes: '',
  }
}

function readFileAsCompressedDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('No se pudo leer la imagen'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => resolve(String(reader.result || ''))
      img.onload = () => {
        const maxSide = 480
        const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1))
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(img.width * scale))
        canvas.height = Math.max(1, Math.round(img.height * scale))
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(String(reader.result || ''))
          return
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/png', 0.85))
      }
      img.src = String(reader.result || '')
    }
    reader.readAsDataURL(file)
  })
}

export default function LaserQuoteBuilder({
  clients,
  orders,
  tumblers,
  engravingTypes,
  volumeTiers,
  business,
  preselectedClientId,
  editingOrder,
  initialProposal360,
  onSelectSection,
  onCreateClient,
  onSaveOrder,
  onCancel,
}) {
  const fileInputRef = useRef(null)

  const [clientId, setClientId] = useState(
    editingOrder?.clientId || preselectedClientId || clients[0]?.id || '',
  )
  const [status, setStatus] = useState(editingOrder?.status || 'cotizado')
  const [deliveryDate, setDeliveryDate] = useState(editingOrder?.deliveryDate || '')
  const [generalNotes, setGeneralNotes] = useState(editingOrder?.generalNotes || '')
  const [paymentLink, setPaymentLink] = useState(
    editingOrder?.paymentLink || editingOrder?.totals?.paymentLink || '',
  )
  const [items, setItems] = useState(editingOrder?.items || [])
  const [applyVolumeDiscount, setApplyVolumeDiscount] = useState(
    editingOrder?.applyVolumeDiscount ?? true,
  )
  const [extraDiscountPercent, setExtraDiscountPercent] = useState(
    editingOrder?.extraDiscountPercent ?? 0,
  )
  const [includeIva, setIncludeIva] = useState(editingOrder?.includeIva ?? false)
  const [depositAmount, setDepositAmount] = useState(editingOrder?.depositAmount ?? 0)
  const [requestedDeposit, setRequestedDeposit] = useState(
    editingOrder?.requestedDeposit ?? editingOrder?.totals?.requestedDeposit ?? '',
  )
  const [draft, setDraft] = useState(() =>
    createBlankDraft(tumblers, engravingTypes, initialProposal360),
  )
  const [studio360Open, setStudio360Open] = useState(false)
  const [isDraggingDesign, setIsDraggingDesign] = useState(false)
  const [pasteFeedback, setPasteFeedback] = useState('')
  const [error, setError] = useState('')
  const [copiedWhatsApp, setCopiedWhatsApp] = useState(false)

  useEffect(() => {
    if (studio360Open) return
    const handlePaste = async (event) => {
      const clipboardItems = event.clipboardData?.items
      if (!clipboardItems) return
      for (const item of clipboardItems) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile()
          if (!file) continue
          try {
            const dataUrl = await readFileAsCompressedDataUrl(file)
            setDraft((prev) => ({
              ...prev,
              hasLaserEngraving: true,
              engravingDesignImage: dataUrl,
              engravingDesignName: prev.engravingDesignName || 'Imagen pegada del portapapeles',
            }))
            setPasteFeedback('Imagen pegada con Ctrl+V')
            window.setTimeout(() => setPasteFeedback(''), 2400)
          } catch {
            // ignorar
          }
          break
        }
      }
    }
    window.addEventListener('paste', handlePaste)
    return () => window.removeEventListener('paste', handlePaste)
  }, [studio360Open])

  useEffect(() => {
    if (preselectedClientId && !editingOrder) {
      setClientId(preselectedClientId)
    }
  }, [preselectedClientId, editingOrder])

  useEffect(() => {
    if (!clientId && clients.length > 0) {
      setClientId(clients[0].id)
    }
  }, [clients, clientId])

  const selectedTumbler = useMemo(
    () => tumblers.find((t) => t.id === draft.tumblerId) || tumblers[0],
    [tumblers, draft.tumblerId],
  )

  const selectedEngravingType = useMemo(
    () => engravingTypes.find((e) => e.id === draft.engravingTypeId) || engravingTypes[0],
    [engravingTypes, draft.engravingTypeId],
  )

  const selectedClient = useMemo(
    () => clients.find((c) => c.id === clientId) || null,
    [clients, clientId],
  )

  const clientOptions = useMemo(
    () =>
      clients.map((c) => ({
        value: c.id,
        label: `${c.name}${c.company ? ` · ${c.company}` : ''}${c.phone ? ` (${c.phone})` : ''}`,
      })),
    [clients],
  )

  const statusOptions = useMemo(
    () =>
      ORDER_STATUSES.map((st) => ({
        value: st.id,
        label: st.label,
        dotClass: st.dotClass,
      })),
    [],
  )

  const positionOptions = useMemo(
    () =>
      ENGRAVING_POSITIONS.map((p) => ({
        value: p.id,
        label: p.label,
      })),
    [],
  )

  const draftCalc = useMemo(() => calculateItemTotals(draft), [draft])

  const liveSummaryItems = useMemo(() => {
    if (items.length > 0) return items
    if (!selectedTumbler) return []
    return [
      {
        id: 'live-draft-preview',
        tumblerId: selectedTumbler.id,
        tumblerName: selectedTumbler.name,
        tumblerImage: !isDefaultBlackColor(draft.tumblerColorHex)
          ? selectedTumbler.studioImage || selectedTumbler.image
          : selectedTumbler.image,
        tumblerColor: draft.tumblerColorName || selectedTumbler.color,
        tumblerColorId: draft.tumblerColorId || 'negro',
        tumblerColorHex: draft.tumblerColorHex || '#181a1f',
        quantity: Math.max(1, Number(draft.quantity) || 1),
        unitTumblerPrice: Math.max(0, Number(draft.unitTumblerPrice) || 0),
        hasLaserEngraving: Boolean(draft.hasLaserEngraving),
        engravingTypeId: draft.hasLaserEngraving ? selectedEngravingType?.id || 'texto' : '',
        engravingTypeLabel: draft.hasLaserEngraving
          ? selectedEngravingType?.label || 'Grabado láser'
          : '',
        unitEngravingPrice: draft.hasLaserEngraving
          ? Math.max(0, Number(draft.unitEngravingPrice) || 0)
          : 0,
        engravingText: draft.hasLaserEngraving ? draft.engravingText : '',
        engravingPosition: draft.hasLaserEngraving ? draft.engravingPosition : 'frente-centrado',
        engravingDesignName: draft.hasLaserEngraving ? draft.engravingDesignName : '',
        proposal360Image: draft.hasLaserEngraving ? draft.proposal360Image : '',
      },
    ]
  }, [items, selectedTumbler, selectedEngravingType, draft])

  const quoteTotals = useMemo(
    () =>
      calculateQuoteTotals({
        items: liveSummaryItems,
        applyVolumeDiscount,
        volumeTiers,
        extraDiscountPercent,
        includeIva,
        depositAmount,
        requestedDeposit: Number(requestedDeposit) || 0,
      }),
    [
      liveSummaryItems,
      applyVolumeDiscount,
      volumeTiers,
      extraDiscountPercent,
      includeIva,
      depositAmount,
      requestedDeposit,
    ],
  )

  const previewFolio = editingOrder?.folio || generateOrderFolio(orders)

  const handleSelectTumbler = (tumbler) => {
    const defaultCol = getTumblerColors(tumbler)[0]
    setDraft((prev) => {
      const keepCustomColor = prev.tumblerColorId && prev.tumblerColorId !== 'negro'
      return {
        ...prev,
        tumblerId: tumbler.id,
        unitTumblerPrice: tumbler.basePrice,
        tumblerColorId: keepCustomColor ? prev.tumblerColorId : defaultCol?.id || 'negro',
        tumblerColorName: keepCustomColor ? prev.tumblerColorName : defaultCol?.name || tumbler.color,
        tumblerColorHex: keepCustomColor ? prev.tumblerColorHex : defaultCol?.hex || '#181a1f',
      }
    })
  }

  const handleSelectEngravingType = (engType) => {
    setDraft((prev) => {
      const is360Type = engType.id === '360' || engType.id === '360-incluido' || engType.id === 'texto'
      return {
        ...prev,
        engravingTypeId: engType.id,
        unitEngravingPrice: engType.price,
        engravingPosition: is360Type ? 'envolvente-360' : prev.engravingPosition,
        engravingDimensions: is360Type ? '360° completo' : prev.engravingDimensions,
      }
    })
  }

  const processDesignFile = async (file) => {
    if (!file || !file.type.startsWith('image/')) return
    try {
      const dataUrl = await readFileAsCompressedDataUrl(file)
      setDraft((prev) => ({
        ...prev,
        engravingDesignImage: dataUrl,
        engravingDesignName: prev.engravingDesignName || formatCleanDesignName(file.name),
      }))
    } catch {
      setError('No se pudo cargar la imagen del diseño.')
    }
  }

  const handleDesignUpload = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    await processDesignFile(file)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleDesignDrop = async (event) => {
    event.preventDefault()
    setIsDraggingDesign(false)
    const file = event.dataTransfer?.files?.[0]
    if (file) {
      await processDesignFile(file)
    }
  }

  const buildItemFromDraft = () => {
    const tumbler = selectedTumbler
    const engType = selectedEngravingType
    const chosenColorName = String(draft.tumblerColorName || '').trim() || tumbler.color
    const chosenColorHex = draft.tumblerColorHex || '#181a1f'
    const chosenColorId = draft.tumblerColorId || 'negro'
    return {
      id: draft.id || createId('item'),
      tumblerId: tumbler.id,
      tumblerName: tumbler.name,
      tumblerImage: !isDefaultBlackColor(chosenColorHex)
        ? tumbler.studioImage || tumbler.image
        : tumbler.image,
      tumblerColor: chosenColorName,
      tumblerColorId: chosenColorId,
      tumblerColorHex: chosenColorHex,
      quantity: Math.max(1, Number(draft.quantity) || 1),
      unitTumblerPrice: Math.max(0, Number(draft.unitTumblerPrice) || 0),
      hasLaserEngraving: Boolean(draft.hasLaserEngraving),
      engravingTypeId: draft.hasLaserEngraving ? engType?.id || 'texto' : '',
      engravingTypeLabel: draft.hasLaserEngraving ? engType?.label || 'Grabado láser' : '',
      unitEngravingPrice: draft.hasLaserEngraving ? Math.max(0, Number(draft.unitEngravingPrice) || 0) : 0,
      engravingText: draft.hasLaserEngraving ? draft.engravingText.trim() : '',
      engravingFont: draft.hasLaserEngraving ? draft.engravingFont : 'modern',
      engravingPosition: draft.hasLaserEngraving ? draft.engravingPosition : 'frente-centrado',
      engravingDimensions: draft.hasLaserEngraving ? draft.engravingDimensions.trim() : '',
      engravingDesignName: draft.hasLaserEngraving ? draft.engravingDesignName.trim() : '',
      engravingDesignImage: draft.hasLaserEngraving ? draft.engravingDesignImage : '',
      proposal360Image: draft.hasLaserEngraving ? draft.proposal360Image || '' : '',
      engravingNotes: draft.hasLaserEngraving ? draft.engravingNotes.trim() : '',
    }
  }

  const handleAddOrUpdateItem = () => {
    setError('')
    if (!selectedTumbler) {
      setError('Selecciona un modelo de termo.')
      return
    }
    if (
      draft.hasLaserEngraving &&
      !draft.engravingText.trim() &&
      !draft.engravingDesignName.trim() &&
      !draft.engravingDesignImage &&
      !draft.proposal360Image
    ) {
      setError(
        'Indica qué grabado láser llevará el termo (escribe el texto, nombre del diseño, sube la imagen o genera la propuesta 360°).',
      )
      return
    }

    const built = buildItemFromDraft()
    setItems((prev) => {
      if (draft.id) {
        return prev.map((it) => (it.id === draft.id ? built : it))
      }
      return [...prev, built]
    })
    setDraft(createBlankDraft(tumblers, engravingTypes))
  }

  const handleEditItem = (item) => {
    const matchedTumbler = tumblers.find((t) => t.id === item.tumblerId) || tumblers[0]
    const colorMeta = getTumblerColorMeta(matchedTumbler, item.tumblerColorId || item.tumblerColor)
    setDraft({
      id: item.id,
      tumblerId: item.tumblerId,
      tumblerColorId: item.tumblerColorId || colorMeta.id,
      tumblerColorName: item.tumblerColor || colorMeta.name,
      tumblerColorHex: item.tumblerColorHex || colorMeta.hex,
      quantity: item.quantity,
      unitTumblerPrice: item.unitTumblerPrice,
      hasLaserEngraving: item.hasLaserEngraving,
      engravingTypeId: item.engravingTypeId || engravingTypes[0]?.id || 'texto',
      unitEngravingPrice: item.unitEngravingPrice || engravingTypes[0]?.price || 80,
      engravingText: item.engravingText || '',
      engravingFont: item.engravingFont || 'modern',
      engravingPosition: item.engravingPosition || 'frente-centrado',
      engravingDimensions: item.engravingDimensions || '5 x 8 cm',
      engravingDesignName: item.engravingDesignName || '',
      engravingDesignImage: item.engravingDesignImage || '',
      proposal360Image: item.proposal360Image || '',
      engravingNotes: item.engravingNotes || '',
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleRemoveItem = (itemId) => {
    setItems((prev) => prev.filter((it) => it.id !== itemId))
    if (draft.id === itemId) {
      setDraft(createBlankDraft(tumblers, engravingTypes))
    }
  }

  const buildOrderPayload = (itemsList) => {
    const computedTotals = calculateQuoteTotals({
      items: itemsList,
      applyVolumeDiscount,
      volumeTiers,
      extraDiscountPercent,
      includeIva,
      depositAmount,
      requestedDeposit: Number(requestedDeposit) || 0,
      paymentLink,
    })

    const nowIso = new Date().toISOString()
    return {
      id: editingOrder?.id || createId('ord'),
      folio: previewFolio,
      sectionId: 'termo-laser',
      clientId,
      status,
      items: itemsList,
      paymentLink: paymentLink.trim(),
      requestedDeposit: computedTotals.requestedDeposit || 0,
      applyVolumeDiscount,
      extraDiscountPercent: Number(extraDiscountPercent) || 0,
      includeIva,
      depositAmount: computedTotals.depositAmount,
      deliveryDate,
      generalNotes: generalNotes.trim(),
      totals: computedTotals,
      createdAt: editingOrder?.createdAt || nowIso,
      updatedAt: nowIso,
    }
  }

  const handlePersistOrder = (openQuoteAfter = false) => {
    setError('')
    if (!clientId) {
      setError('Selecciona un cliente o crea uno nuevo antes de guardar el pedido.')
      return
    }

    let finalItems = items
    if (finalItems.length === 0) {
      // Si el usuario llenó la partida pero olvidó dar clic en "Agregar", la incorporamos si es válida
      if (
        !draft.hasLaserEngraving ||
        draft.engravingText.trim() ||
        draft.engravingDesignName.trim() ||
        draft.engravingDesignImage ||
        draft.proposal360Image
      ) {
        finalItems = [buildItemFromDraft()]
      } else {
        setError(
          'Agrega al menos un termo al pedido (y especifica qué grabado láser llevará si activaste grabado).',
        )
        return
      }
    }

    const payload = buildOrderPayload(finalItems)
    onSaveOrder(payload, openQuoteAfter)
  }

  const handleCopyPreviewWhatsApp = async () => {
    const itemsList =
      items.length > 0
        ? items
        : [buildItemFromDraft()]
    const tempOrder = buildOrderPayload(itemsList)
    const text = buildWhatsAppQuoteText(tempOrder, selectedClient, business)
    try {
      await navigator.clipboard.writeText(text)
      setCopiedWhatsApp(true)
      setTimeout(() => setCopiedWhatsApp(false), 2000)
    } catch {
      window.prompt('Copia el resumen para WhatsApp:', text)
    }
  }

  const handleSendDirectWhatsApp = async () => {
    const itemsList = items.length > 0 ? items : [buildItemFromDraft()]
    const tempOrder = buildOrderPayload(itemsList)
    try {
      await shareQuotePdfViaWhatsApp({
        order: tempOrder,
        client: selectedClient,
        business,
        includeBankDetails: business?.showBankDetailsInQuote !== false,
      })
    } catch {
      handleCopyPreviewWhatsApp()
    }
  }

  const handleSetHalfDeposit = () => {
    const pct = Number(business?.defaultDepositPercent) || 50
    const suggested = Math.round(((quoteTotals.total * pct) / 100) * 100) / 100
    setDepositAmount(suggested)
  }

  return (
    <div className="space-y-7">
      {/* Selector de Apartado / Servicio */}
      <div className="studio-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5 sm:p-6">
        <div className="flex items-center gap-3">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-xl border border-slate-700 p-2 text-slate-300 hover:bg-slate-800"
              title="Volver"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-amber-500/15 px-2 py-0.5 font-mono text-xs font-bold text-amber-400">
                {previewFolio}
              </span>
              <h2 className="text-lg font-extrabold text-white">
                {editingOrder ? 'Editar Pedido y Cotización' : 'Levantar Pedido y Cotizar'}
              </h2>
            </div>
            <p className="text-xs text-slate-400">
              Primer apartado activo: <strong className="text-amber-300">Cotización de Termo Grabado Láser</strong>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {SERVICE_SECTIONS.map((section) => {
            const isCurrent = section.id === 'termo-laser'
            const clickable = section.active && !editingOrder && Boolean(onSelectSection)
            return (
              <button
                key={section.id}
                type="button"
                disabled={!clickable && !isCurrent}
                onClick={() => clickable && onSelectSection?.(section.id)}
                className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs transition ${
                  isCurrent
                    ? 'border-amber-500/50 bg-amber-500/15 font-bold text-amber-300 shadow-sm shadow-amber-500/10'
                    : section.active
                      ? clickable
                        ? 'cursor-pointer border-slate-700 bg-slate-900/80 font-semibold text-slate-200 hover:border-sky-400/50 hover:text-sky-200'
                        : 'border-slate-800 bg-slate-950/60 text-slate-400'
                      : 'cursor-not-allowed border-slate-800 bg-slate-950/60 text-slate-500'
                }`}
                title={section.description}
              >
                {section.id === 'termo-laser' ? (
                  <Flame className="h-3.5 w-3.5 text-amber-400" />
                ) : section.id === 'impresion-3d' ? (
                  <Puzzle className="h-3.5 w-3.5 text-sky-400" />
                ) : (
                  <Layers className="h-3.5 w-3.5 text-slate-600" />
                )}
                <span>{section.shortName}</span>
                <span className="rounded bg-slate-950/70 px-1.5 py-0.5 text-[10px]">
                  {isCurrent ? 'Seleccionado' : section.active ? 'Cambiar' : 'Pronto'}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          <span>{error}</span>
          <button type="button" onClick={() => setError('')} className="text-rose-300 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Paso 1: Cliente */}
      <section className="studio-card rounded-2xl p-6 sm:p-7">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-amber-400">
              1. Cliente del pedido
            </h3>
            <p className="text-xs text-slate-400">
              El pedido y su cotización quedarán guardados automáticamente en la carpeta de este cliente.
            </p>
          </div>
          <button
            type="button"
            onClick={onCreateClient}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs font-bold text-amber-300 hover:bg-amber-500/20"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Nuevo cliente rápido
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="space-y-1.5 md:col-span-2">
            <Label>Seleccionar carpeta de cliente *</Label>
            <Select
              value={clientId}
              onValueChange={setClientId}
              options={clientOptions}
              placeholder="— Primero crea un cliente —"
            />
          </div>

          <div className="space-y-1.5">
            <Label>Estatus del pedido</Label>
            <Select
              value={status}
              onValueChange={setStatus}
              options={statusOptions}
            />
          </div>
        </div>
      </section>

      {/* Paso 2: Selección de Termo y Especificación de Grabado Láser */}
      <section className="grid grid-cols-1 gap-7 xl:grid-cols-12">
        <div className="studio-card space-y-6 rounded-2xl p-6 sm:p-7 xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-amber-400">
                2. Termo y Especificaciones de Grabado Láser
              </h3>
              <p className="text-xs text-slate-400">
                Elige uno de los 2 modelos de termo que manejamos e indica si llevará grabado láser y qué diseño será.
              </p>
            </div>
            {draft.id && (
              <button
                type="button"
                onClick={() => setDraft(createBlankDraft(tumblers, engravingTypes))}
                className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-800"
              >
                Cancelar edición de partida
              </button>
            )}
          </div>

          {/* Tarjetas visuales de los 2 termos */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {tumblers.map((tumbler) => {
              const isSelected = selectedTumbler?.id === tumbler.id
              return (
                <button
                  key={tumbler.id}
                  type="button"
                  onClick={() => handleSelectTumbler(tumbler)}
                  className={`group flex gap-3.5 rounded-2xl border p-3.5 text-left transition ${
                    isSelected
                      ? 'border-amber-500 bg-amber-500/10 shadow-lg shadow-amber-500/10'
                      : 'border-slate-800 bg-slate-950/70 hover:border-slate-700'
                  }`}
                >
                  <div className="product-stage flex h-24 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl p-1.5">
                    <img
                      src={tumbler.image}
                      alt={tumbler.name}
                      className="h-full w-full object-contain transition group-hover:scale-105"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-300">
                        {tumbler.tier}
                      </span>
                      <span className="text-sm font-extrabold text-amber-400">
                        {formatMXN(tumbler.basePrice)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm font-bold text-white">{tumbler.name}</p>
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-400">
                      {tumbler.fullName}
                    </p>
                    <p className="mt-1.5 text-[11px] text-slate-300">
                      {tumbler.capacity} · {tumbler.color}
                    </p>
                  </div>
                </button>
              )
            })}
          </div>

          {/* Selector de color del termo */}
          <div className="studio-well rounded-2xl p-4">
            <TumblerColorPicker
              tumbler={selectedTumbler}
              selectedColorId={draft.tumblerColorId}
              selectedColorName={draft.tumblerColorName}
              selectedColorHex={draft.tumblerColorHex}
              allowCustom
              label="Color del termo (se refleja en la vista previa y cotización)"
              onSelectColor={(color) =>
                setDraft((prev) => ({
                  ...prev,
                  tumblerColorId: color.id,
                  tumblerColorName: color.name,
                  tumblerColorHex: color.hex,
                }))
              }
            />
          </div>

          {/* Cantidad y precio unitario del termo */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Cantidad de termos
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      quantity: Math.max(1, (Number(prev.quantity) || 1) - 1),
                    }))
                  }
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-950 text-slate-200 hover:bg-slate-800"
                  aria-label="Restar 1"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  type="number"
                  min={1}
                  value={draft.quantity}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      quantity: Math.max(1, Number(e.target.value) || 1),
                    }))
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-2 py-2 text-center text-sm font-bold text-white focus:border-amber-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      quantity: (Number(prev.quantity) || 1) + 1,
                    }))
                  }
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-950 text-slate-200 hover:bg-slate-800"
                  aria-label="Sumar 1"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {[1, 6, 12, 24].map((presetQty) => (
                  <button
                    key={presetQty}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, quantity: presetQty }))}
                    className={`rounded-lg px-2 py-0.5 text-[10px] font-bold transition ${
                      Number(draft.quantity) === presetQty
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {presetQty} pza{presetQty > 1 ? 's' : ''}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Precio unitario termo (MXN)
              </label>
              <input
                type="number"
                min={0}
                step="1"
                value={draft.unitTumblerPrice}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    unitTumblerPrice: Math.max(0, Number(e.target.value) || 0),
                  }))
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                ¿Lleva grabado en láser?
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, hasLaserEngraving: true }))}
                  className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                    draft.hasLaserEngraving
                      ? 'border-amber-500 bg-amber-500 text-slate-950'
                      : 'border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  Sí, Láser
                </button>
                <button
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, hasLaserEngraving: false }))}
                  className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                    !draft.hasLaserEngraving
                      ? 'border-slate-500 bg-slate-200 text-slate-950'
                      : 'border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  No (Liso)
                </button>
              </div>
            </div>
          </div>

          {/* Detalles del grabado láser */}
          {draft.hasLaserEngraving && (
            <div className="studio-well space-y-4 rounded-2xl border-l-2 border-l-amber-400 p-4 sm:p-5">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-400" />
                <h4 className="text-sm font-bold text-amber-300">
                  Configuración del Grabado Láser (¿Qué grabado va a ser?)
                </h4>
              </div>

              {/* Tipo de grabado */}
              <div>
                <label className="mb-2 block text-xs font-semibold text-slate-300">
                  Tipo de grabado láser
                </label>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {engravingTypes.map((eng) => {
                    const active = draft.engravingTypeId === eng.id
                    return (
                      <button
                        key={eng.id}
                        type="button"
                        onClick={() => handleSelectEngravingType(eng)}
                        className={`rounded-xl border p-3 text-left transition ${
                          active
                            ? 'border-amber-500 bg-amber-500/15'
                            : 'border-slate-800 bg-slate-950/70 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-white">{eng.label}</span>
                          <span className="text-xs font-extrabold text-amber-400">
                            +{formatMXN(eng.price)}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-slate-400">{eng.description}</p>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                    Texto / Nombre / Frase a grabar
                  </label>
                  <input
                    type="text"
                    value={draft.engravingText}
                    onChange={(e) => setDraft((prev) => ({ ...prev, engravingText: e.target.value }))}
                    placeholder="Ej. Dr. Juan Pérez / Feliz Cumpleaños / Logo Empresa"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                    Extra texto / grabado c/u (MXN)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="1"
                    value={draft.unitEngravingPrice}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        unitEngravingPrice: Math.max(0, Number(e.target.value) || 0),
                      }))
                    }
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Selector visual de Tipografía */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Estilo de tipografía (vista previa real)
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {ENGRAVING_FONTS.map((f) => {
                    const active = draft.engravingFont === f.id
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setDraft((prev) => ({ ...prev, engravingFont: f.id }))}
                        className={`rounded-xl border px-2.5 py-2 text-center transition ${
                          active
                            ? 'border-amber-500 bg-amber-500/15 text-amber-200'
                            : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <p className={`${f.className} truncate text-sm font-semibold text-white`}>
                          {draft.engravingText?.trim() || f.sample}
                        </p>
                        <p className="mt-0.5 text-[10px] text-slate-400">{f.label}</p>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Posición y Dimensiones */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Posición en el termo</Label>
                  <Select
                    value={draft.engravingPosition}
                    onValueChange={(val) =>
                      setDraft((prev) => ({ ...prev, engravingPosition: val }))
                    }
                    options={positionOptions}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Medida aprox. grabado</Label>
                  <Input
                    value={draft.engravingDimensions}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, engravingDimensions: e.target.value }))
                    }
                    placeholder="Ej. 5 x 8 cm"
                  />
                </div>
              </div>

              {/* Subir imagen / logo del cliente */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                    Nombre / Descripción del diseño o logo
                  </label>
                  <input
                    type="text"
                    value={draft.engravingDesignName}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, engravingDesignName: e.target.value }))
                    }
                    placeholder="Ej. Escudo UNAM / Logo Veterinaria / Corazón línea fina"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none"
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label className="block text-xs font-semibold text-slate-300">
                      Logo / Diseño (Arrastra, sube o Ctrl+V)
                    </label>
                    {pasteFeedback && (
                      <span className="text-[10px] font-bold text-emerald-400">
                        {pasteFeedback}
                      </span>
                    )}
                  </div>
                  <div
                    onDragOver={(e) => {
                      e.preventDefault()
                      setIsDraggingDesign(true)
                    }}
                    onDragLeave={() => setIsDraggingDesign(false)}
                    onDrop={handleDesignDrop}
                    className="flex items-center gap-2"
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleDesignUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-dashed px-3 py-2.5 text-xs font-semibold transition ${
                        isDraggingDesign
                          ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                          : 'border-amber-500/45 bg-slate-950 text-amber-300 hover:bg-slate-900'
                      }`}
                    >
                      <ImagePlus className="h-4 w-4" />
                      {draft.engravingDesignImage
                        ? 'Cambiar imagen'
                        : isDraggingDesign
                          ? 'Suelta la imagen aquí'
                          : 'Subir / Arrastrar / Ctrl+V'}
                    </button>
                    {draft.engravingDesignImage && (
                      <button
                        type="button"
                        onClick={() => setDraft((prev) => ({ ...prev, engravingDesignImage: '' }))}
                        className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-2.5 text-rose-300 hover:bg-rose-500/20"
                        title="Quitar imagen"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Indicaciones para el grabado láser
                </label>
                <textarea
                  rows={2}
                  value={draft.engravingNotes}
                  onChange={(e) => setDraft((prev) => ({ ...prev, engravingNotes: e.target.value }))}
                  placeholder="Ej. Alinear al centro de la boquilla, invertir colores del logo, enviar foto previa..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none"
                />
              </div>

              {/* Generador de Propuesta Visual 360° (4 Vistas) */}
              <div className="rounded-xl border border-amber-500/35 bg-slate-950/80 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-amber-300">
                      Propuesta Visual 360° (FRENTE · IZQUIERDA · REVERSO · DERECHA)
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Genera la lámina de 4 vistas proyectada sobre el termo para mostrar al cliente y anexarla a su cotización.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setStudio360Open(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-400"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      {draft.proposal360Image ? 'Editar propuesta 360°' : 'Crear propuesta 360° (4 vistas)'}
                    </button>
                    {draft.proposal360Image && (
                      <button
                        type="button"
                        onClick={() => setDraft((prev) => ({ ...prev, proposal360Image: '' }))}
                        className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-2 text-rose-300 hover:bg-rose-500/20"
                        title="Quitar propuesta 360°"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {draft.proposal360Image && (
                  <div className="mt-3 overflow-hidden rounded-xl border border-slate-800 bg-[#ddd7cf]">
                    <img
                      src={draft.proposal360Image}
                      alt="Propuesta visual 360 grados 4 vistas"
                      className="block h-auto w-full"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Barra inferior de la partida */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/90 px-4 py-3">
            <div>
              <p className="text-xs text-slate-400">
                Subtotal de esta partida ({draftCalc.quantity}{' '}
                {draftCalc.quantity === 1 ? 'termo' : 'termos'})
              </p>
              <p className="text-lg font-extrabold text-white">
                {formatMXN(draftCalc.lineSubtotal)}{' '}
                <span className="text-xs font-normal text-slate-400">
                  ({formatMXN(draftCalc.unitTotal)} c/u)
                </span>
              </p>
            </div>

            <button
              type="button"
              onClick={handleAddOrUpdateItem}
              className="btn-laser inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-extrabold"
            >
              <Plus className="h-4 w-4" />
              {draft.id ? 'Actualizar partida' : 'Agregar termo al pedido'}
            </button>
          </div>
        </div>

        {/* Columna derecha: Vista previa en vivo del termo + grabado */}
        <div className="space-y-4 xl:col-span-4">
          <TumblerLaserPreview
            tumbler={selectedTumbler}
            tumblerColorName={draft.tumblerColorName || selectedTumbler?.color}
            tumblerColorHex={draft.tumblerColorHex || '#181a1f'}
            hasLaserEngraving={draft.hasLaserEngraving}
            engravingText={draft.engravingText}
            engravingFont={draft.engravingFont}
            engravingPosition={draft.engravingPosition}
            engravingDesignImage={draft.engravingDesignImage}
            engravingDesignName={draft.engravingDesignName}
            engravingTypeLabel={selectedEngravingType?.label}
          />

          <div className="studio-card rounded-2xl p-4 text-xs text-slate-400">
            <p className="font-bold text-slate-200">Ficha rápida del termo seleccionado</p>
            <ul className="mt-2 space-y-1.5">
              <li>
                <span className="text-slate-500">Modelo:</span> {selectedTumbler?.name}
              </li>
              <li className="flex items-center gap-1.5">
                <span className="text-slate-500">Color elegido:</span>
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full border border-white/30"
                  style={{ backgroundColor: draft.tumblerColorHex || '#181a1f' }}
                />
                <span className="font-semibold text-slate-200">
                  {draft.tumblerColorName || selectedTumbler?.color}
                </span>
              </li>
              <li>
                <span className="text-slate-500">Material:</span> {selectedTumbler?.material}
              </li>
              <li>
                <span className="text-slate-500">Incluye:</span> {selectedTumbler?.includes}
              </li>
              <li>
                <span className="text-slate-500">SKU:</span>{' '}
                <span className="font-mono text-slate-300">{selectedTumbler?.sku}</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Paso 3: Partidas agregadas + Totales y Cotización */}
      <section className="grid grid-cols-1 gap-7 xl:grid-cols-12">
        {/* Lista de partidas del pedido */}
        <div className="studio-card rounded-2xl p-6 sm:p-7 xl:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold uppercase tracking-wider text-amber-400">
              3. Detalle del Pedido ({items.length}{' '}
              {items.length === 1 ? 'partida' : 'partidas'})
            </h3>
            <span className="text-xs text-slate-400">
              {quoteTotals.totalUnits} {quoteTotals.totalUnits === 1 ? 'termo' : 'termos'} en total
            </span>
          </div>

          {items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-800 bg-slate-950/50 p-6 text-center">
              <p className="text-sm font-semibold text-slate-300">
                Todavía no agregas partidas a la lista
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Configura arriba el termo y su grabado láser, luego haz clic en{' '}
                <strong className="text-amber-300">“Agregar termo al pedido”</strong>. Puedes
                combinar varios termos Owala y MEWAY en una misma cotización.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item) => {
                const calc = calculateItemTotals(item)
                const fontMeta = getEngravingFontMeta(item.engravingFont)
                const meta = getItemBreakdownLabels(item)
                return (
                  <div
                    key={item.id}
                    className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-950/80 p-3.5 sm:flex-row"
                  >
                    <div className="product-stage flex h-20 w-20 shrink-0 items-center justify-center rounded-xl p-1.5">
                      <ColoredTumblerImage
                        tumblerId={item.tumblerId}
                        src={item.tumblerImage}
                        colorHex={item.tumblerColorHex}
                        alt={item.tumblerName}
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-white">
                            {item.quantity}x {item.tumblerName}
                          </p>
                          {item.tumblerColor && (
                            <p className="mt-0.5 inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-300">
                              <span
                                className="inline-block h-2.5 w-2.5 rounded-full border border-white/30"
                                style={{ backgroundColor: item.tumblerColorHex || '#181a1f' }}
                              />
                              <span>Color: {item.tumblerColor}</span>
                            </p>
                          )}
                          <p className="text-[11px] text-slate-400">
                            {meta.baseLabel}: {formatMXN(item.unitTumblerPrice)}
                            {item.hasLaserEngraving && calc.unitEngravingPrice > 0
                              ? ` + ${meta.extraLabel}: ${formatMXN(calc.unitEngravingPrice)}`
                              : ''}
                            {calc.quantity > 1 ? ' c/u' : ''}
                          </p>
                        </div>
                        <p className="text-sm font-extrabold text-emerald-400">
                          {formatMXN(calc.lineSubtotal)}
                        </p>
                      </div>

                      {item.hasLaserEngraving ? (
                        <div className="mt-2 rounded-lg border border-amber-500/25 bg-amber-500/10 p-2 text-xs">
                          <p className="font-semibold text-amber-300">
                            {meta.specTitle} · {getEngravingPositionLabel(item.engravingPosition)}
                            {meta.cleanDimensions ? ` (${meta.cleanDimensions})` : ''}
                          </p>
                          {item.engravingText && (
                            <p className="mt-1 text-slate-200">
                              Texto:{' '}
                              <strong className={`${fontMeta.className} text-white`}>
                                “{item.engravingText}”
                              </strong>
                            </p>
                          )}
                          {(item.engravingDesignName || item.engravingDesignImage) && (
                            <div className="mt-1 flex items-center gap-2">
                              {item.engravingDesignImage && (
                                <img
                                  src={item.engravingDesignImage}
                                  alt="Diseño"
                                  className="h-8 w-8 rounded border border-slate-700 bg-slate-900 object-contain p-0.5"
                                />
                              )}
                              <span className="text-slate-300">
                                Diseño: {formatCleanDesignName(item.engravingDesignName) || 'Imagen adjunta'}
                              </span>
                            </div>
                          )}
                          {item.engravingNotes && (
                            <p className="mt-1 text-[11px] text-slate-400">
                              Notas: {item.engravingNotes}
                            </p>
                          )}
                          {item.proposal360Image && (
                            <div className="mt-2 overflow-hidden rounded-lg border border-amber-500/30 bg-[#ddd7cf]">
                              <img
                                src={item.proposal360Image}
                                alt="Propuesta 360° (4 vistas)"
                                className="block h-auto w-full"
                              />
                            </div>
                          )}
                        </div>
                      ) : (
                        <p className="mt-2 text-xs text-slate-400">Sin grabado láser (termo liso)</p>
                      )}

                      <div className="mt-2.5 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleEditItem(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:bg-slate-800"
                        >
                          <Pencil className="h-3 w-3" />
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(item.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/20"
                        >
                          <Trash2 className="h-3 w-3" />
                          Quitar
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* Notas generales y fecha de entrega */}
          <div className="mt-5 grid grid-cols-1 gap-4 border-t border-slate-800 pt-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Fecha estimada de entrega
              </label>
              <input
                type="date"
                value={deliveryDate}
                onChange={(e) => setDeliveryDate(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Notas generales del pedido
              </label>
              <input
                type="text"
                value={generalNotes}
                onChange={(e) => setGeneralNotes(e.target.value)}
                placeholder="Empaque para regalo, entrega en sucursal, factura..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Resumen financiero / Cotización */}
        <div className="studio-card rounded-2xl p-6 sm:p-7 xl:col-span-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold uppercase tracking-wider text-amber-400">
              Resumen de Cotización (MXN)
            </h3>
            {items.length === 0 && (
              <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                Cálculo en vivo
              </span>
            )}
          </div>

          <div className="space-y-3 text-sm">
            {(() => {
              const sumLabels = getSummaryRowLabels(liveSummaryItems)
              return (
                <>
                  <div className="flex items-center justify-between text-slate-300">
                    <span>
                      {sumLabels.baseRowLabel} ({quoteTotals.totalUnits}{' '}
                      {quoteTotals.totalUnits === 1 ? 'pza' : 'pzas'})
                    </span>
                    <span className="font-semibold text-white">
                      {formatMXN(quoteTotals.tumblersSubtotal)}
                    </span>
                  </div>
                  {quoteTotals.engravingSubtotal > 0 && (
                    <div className="flex items-center justify-between text-slate-300">
                      <span>
                        {sumLabels.extraRowLabel} ({quoteTotals.engravedUnits}{' '}
                        {quoteTotals.engravedUnits === 1 ? 'pza' : 'pzas'})
                      </span>
                      <span className="font-semibold text-white">
                        {formatMXN(quoteTotals.engravingSubtotal)}
                      </span>
                    </div>
                  )}
                </>
              )
            })()}

            <div className="border-t border-white/[0.08] pt-3">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
                <label htmlFor="vol-discount-switch" className="cursor-pointer">
                  Aplicar descuento automático por volumen
                </label>
                <Switch
                  id="vol-discount-switch"
                  checked={applyVolumeDiscount}
                  onCheckedChange={setApplyVolumeDiscount}
                />
              </div>
              {applyVolumeDiscount && quoteTotals.autoVolumePercent > 0 && (
                <p className="mt-1 text-[11px] font-semibold text-emerald-400">
                  ¡Descuento mayoreo aplicado: {quoteTotals.autoVolumePercent}%!
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="space-y-1">
                <Label className="text-[11px] text-slate-400">Descuento extra (%)</Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={extraDiscountPercent}
                  onChange={(e) =>
                    setExtraDiscountPercent(Math.min(100, Math.max(0, Number(e.target.value) || 0)))
                  }
                  className="h-9"
                />
              </div>

              <div className="flex flex-col justify-end">
                <div className="studio-well flex h-9 items-center justify-between rounded-xl px-3 text-xs text-slate-200">
                  <label htmlFor="iva-switch" className="cursor-pointer">
                    Incluir IVA 16%
                  </label>
                  <Switch
                    id="iva-switch"
                    checked={includeIva}
                    onCheckedChange={setIncludeIva}
                  />
                </div>
              </div>
            </div>

            {quoteTotals.discountAmount > 0 && (
              <div className="flex items-center justify-between text-xs text-emerald-400">
                <span>Descuento ({quoteTotals.combinedDiscountPercent}%)</span>
                <span>-{formatMXN(quoteTotals.discountAmount)}</span>
              </div>
            )}

            {includeIva && (
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span>IVA (16%)</span>
                <span>{formatMXN(quoteTotals.ivaAmount)}</span>
              </div>
            )}

            <div className="flex items-center justify-between rounded-xl border border-amber-400/25 bg-gradient-to-r from-amber-500/12 via-amber-500/5 to-transparent px-3.5 py-3">
              <span className="text-sm font-bold uppercase tracking-wider text-slate-200">
                Total Cotización
              </span>
              <span className="font-display text-2xl font-extrabold tabular-nums text-amber-300">
                {formatMXN(quoteTotals.total)}
              </span>
            </div>

            {/* Adelanto solicitado ($) para el PDF / Mercado Pago */}
            <div className="rounded-xl border border-amber-500/25 bg-amber-500/[0.06] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-amber-300">
                  Adelanto a solicitar al cliente (MXN)
                </label>
                <button
                  type="button"
                  onClick={() => setRequestedDeposit('')}
                  className="rounded-lg bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-300 hover:bg-slate-700"
                >
                  Usar {business?.defaultDepositPercent || 50}%
                </button>
              </div>
              <input
                type="number"
                min={0}
                max={quoteTotals.total}
                step="1"
                value={requestedDeposit}
                onChange={(e) => setRequestedDeposit(e.target.value)}
                placeholder={`Automático ${business?.defaultDepositPercent || 50}% (${formatMXN(
                  Math.round(
                    ((quoteTotals.total * (Number(business?.defaultDepositPercent) || 50)) / 100) *
                      100,
                  ) / 100,
                )})`}
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none"
              />
              <p className="text-[10px] text-slate-400">
                Opcional: define un monto exacto en $ en vez del 50% para el PDF y Mercado Pago.
              </p>
            </div>

            {/* Anticipo ya pagado y saldo */}
            <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-slate-300">Anticipo ya pagado (MXN)</label>
                <button
                  type="button"
                  onClick={handleSetHalfDeposit}
                  className="rounded-lg bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-300 hover:bg-amber-500/25"
                >
                  Sugerir {business?.defaultDepositPercent || 50}%
                </button>
              </div>
              <input
                type="number"
                min={0}
                step="1"
                value={depositAmount}
                onChange={(e) => setDepositAmount(Math.max(0, Number(e.target.value) || 0))}
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
              />
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Saldo pendiente al entregar</span>
                <span className="font-bold text-amber-300">
                  {formatMXN(quoteTotals.balanceDue)}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-5 space-y-2.5">
            <Button
              size="lg"
              onClick={() => handlePersistOrder(true)}
              className="w-full"
            >
              <Printer className="h-4 w-4" />
              Guardar Pedido y Ver Cotización
            </Button>

            <div className="grid grid-cols-2 gap-2.5">
              <Button variant="secondary" onClick={() => handlePersistOrder(false)}>
                <Save className="h-4 w-4" />
                Solo guardar
              </Button>

              <Button variant="success" onClick={handleSendDirectWhatsApp}>
                <MessageCircle className="h-4 w-4" />
                PDF por WhatsApp
              </Button>
            </div>
          </div>
        </div>
      </section>

      {studio360Open && (
        <Laser360Studio
          mode="modal"
          tumblers={tumblers}
          initialTumblerId={selectedTumbler?.id}
          initialColorId={draft.tumblerColorId}
          initialColorName={draft.tumblerColorName}
          initialColorHex={draft.tumblerColorHex}
          initialDesignImage={draft.engravingDesignImage}
          initialDesignName={draft.engravingDesignName}
          clientName={selectedClient?.name || ''}
          folio={previewFolio}
          onClose={() => setStudio360Open(false)}
          onAttachProposal={({
            tumblerId,
            tumblerColorId,
            tumblerColorName,
            tumblerColorHex,
            proposal360Image,
            designName,
            sourceDesignImage,
          }) => {
            const matchedTumbler = tumblers.find((t) => t.id === tumblerId) || selectedTumbler
            const eng360 = engravingTypes.find((e) => e.id === '360-incluido') || engravingTypes.find((e) => e.id === '360')
            setDraft((prev) => ({
              ...prev,
              tumblerId: matchedTumbler.id,
              tumblerColorId: tumblerColorId || prev.tumblerColorId,
              tumblerColorName: tumblerColorName || prev.tumblerColorName,
              tumblerColorHex: tumblerColorHex || prev.tumblerColorHex,
              unitTumblerPrice:
                matchedTumbler.id !== prev.tumblerId
                  ? matchedTumbler.basePrice
                  : prev.unitTumblerPrice,
              hasLaserEngraving: true,
              engravingTypeId: eng360 ? eng360.id : prev.engravingTypeId,
              unitEngravingPrice: eng360 ? eng360.price : prev.unitEngravingPrice,
              engravingPosition: 'envolvente-360',
              engravingDimensions:
                prev.engravingDimensions === '5 x 8 cm' ? '360° completo' : prev.engravingDimensions,
              engravingDesignName: prev.engravingDesignName || designName,
              engravingDesignImage: prev.engravingDesignImage || sourceDesignImage,
              proposal360Image,
            }))
            setStudio360Open(false)
          }}
        />
      )}
    </div>
  )
}
