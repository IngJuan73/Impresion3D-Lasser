import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  Box,
  Check,
  Copy,
  CopyPlus,
  Flame,
  ImagePlus,
  Layers,
  Maximize2,
  MessageCircle,
  Minus,
  Package,
  Pencil,
  Plus,
  Printer,
  Puzzle,
  Save,
  Sparkles,
  Trash2,
  UserPlus,
  Wrench,
  X,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import {
  ACCESSORY_CATEGORIES,
  ACCESSORY_UNITS,
  BREAKDOWN_MATERIALS,
  ORDER_STATUSES,
  QUICK_ACCESSORY_PRESETS,
  SERVICE_SECTIONS,
} from '../data/catalog'
import { FILAMENT_COLORS } from '../data/products3d'
import { shareQuotePdfViaWhatsApp } from '../lib/generateQuotePdf'
import {
  buildWhatsAppQuoteText,
  calculateItemTotals,
  calculateQuoteTotals,
  formatMXN,
  generateOrderFolio,
  splitBreakdownItems,
} from '../lib/pricing'
import { createId } from '../lib/storage'

function createBlankPieceDraft() {
  return {
    id: null,
    name: '',
    quantity: 1,
    unitPrice: 0,
    image: '',
    colorId: 'negro',
    colorName: 'Negro',
    colorHex: '#18181b',
    material: 'PLA',
    dimensions: '',
    finish: '',
    weightGrams: '',
    printTime: '',
    specsNotes: '',
  }
}

function createBlankAccessoryDraft() {
  return {
    id: null,
    name: '',
    category: 'Tornillería / Herrajes',
    quantity: 1,
    unitLabel: 'pza',
    unitPrice: 0,
    spec: '',
    image: '',
    specsNotes: '',
  }
}

function readImageAsCompressedDataUrl(file, maxSide = 760) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('No se pudo leer la imagen'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => resolve(String(reader.result || ''))
      img.onload = () => {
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
        const isPng = file.type === 'image/png' || file.type === 'image/webp'
        resolve(canvas.toDataURL(isPng ? 'image/webp' : 'image/jpeg', 0.86))
      }
      img.src = String(reader.result || '')
    }
    reader.readAsDataURL(file)
  })
}

export default function BreakdownQuoteBuilder({
  clients,
  orders,
  volumeTiers,
  business,
  preselectedClientId,
  editingOrder,
  onSelectSection,
  onCreateClient,
  onSaveOrder,
  onCancel,
  onOpenImageLightbox,
}) {
  const pieceFileRef = useRef(null)
  const accessoryFileRef = useRef(null)
  const assembledFileRef = useRef(null)

  const initialSplit = useMemo(() => {
    if (!editingOrder?.items) return { pieces: [], accessories: [] }
    return splitBreakdownItems(editingOrder.items)
  }, [editingOrder])

  const initialMeta = editingOrder?.projectMeta || editingOrder?.totals?.projectMeta || {}

  const [clientId, setClientId] = useState(
    editingOrder?.clientId || preselectedClientId || clients[0]?.id || '',
  )
  const [status, setStatus] = useState(editingOrder?.status || 'cotizado')
  const [deliveryDate, setDeliveryDate] = useState(editingOrder?.deliveryDate || '')
  const [generalNotes, setGeneralNotes] = useState(editingOrder?.generalNotes || '')
  const [paymentLink, setPaymentLink] = useState(
    editingOrder?.paymentLink || editingOrder?.totals?.paymentLink || '',
  )

  // Proyecto / Pieza final armada
  const [projectName, setProjectName] = useState(initialMeta.projectName || '')
  const [projectSubtitle, setProjectSubtitle] = useState(initialMeta.projectSubtitle || '')
  const [assembledImage, setAssembledImage] = useState(initialMeta.assembledImage || '')
  const [assembledNotes, setAssembledNotes] = useState(initialMeta.assembledNotes || '')
  const [assemblyCost, setAssemblyCost] = useState(Number(initialMeta.assemblyCost) || 0)
  const [assemblyLabel, setAssemblyLabel] = useState(
    initialMeta.assemblyLabel || 'Mano de obra / Armado y ensamble',
  )

  // Listas desglosadas
  const [pieces, setPieces] = useState(initialSplit.pieces)
  const [accessories, setAccessories] = useState(initialSplit.accessories)

  // Borradores de captura
  const [pieceDraft, setPieceDraft] = useState(() => createBlankPieceDraft())
  const [accDraft, setAccDraft] = useState(() => createBlankAccessoryDraft())

  // Financiero
  const [extraDiscountPercent, setExtraDiscountPercent] = useState(
    editingOrder?.extraDiscountPercent ?? 0,
  )
  const [includeIva, setIncludeIva] = useState(editingOrder?.includeIva ?? false)
  const [depositAmount, setDepositAmount] = useState(editingOrder?.depositAmount ?? 0)
  const [requestedDeposit, setRequestedDeposit] = useState(
    editingOrder?.requestedDeposit ?? editingOrder?.totals?.requestedDeposit ?? '',
  )

  // UI feedback
  const [activePasteTarget, setActivePasteTarget] = useState('piece') // 'piece' | 'accessory' | 'assembled'
  const [draggingZone, setDraggingZone] = useState('')
  const [pasteNotice, setPasteNotice] = useState('')
  const [error, setError] = useState('')
  const [copiedWhatsApp, setCopiedWhatsApp] = useState(false)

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

  // Pegar imagen con Ctrl+V según la zona activa
  useEffect(() => {
    const handlePaste = async (event) => {
      const clipboardItems = event.clipboardData?.items
      if (!clipboardItems) return
      for (const item of clipboardItems) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile()
          if (!file) continue
          try {
            const maxSide = activePasteTarget === 'assembled' ? 1024 : 760
            const dataUrl = await readImageAsCompressedDataUrl(file, maxSide)
            if (activePasteTarget === 'assembled') {
              setAssembledImage(dataUrl)
              setPasteNotice('Imagen de pieza armada pegada (Ctrl+V)')
            } else if (activePasteTarget === 'accessory') {
              setAccDraft((prev) => ({ ...prev, image: dataUrl }))
              setPasteNotice('Imagen de accesorio pegada (Ctrl+V)')
            } else {
              setPieceDraft((prev) => ({ ...prev, image: dataUrl }))
              setPasteNotice('Imagen de pieza pegada (Ctrl+V)')
            }
            window.setTimeout(() => setPasteNotice(''), 2500)
          } catch {
            // ignorar
          }
          break
        }
      }
    }
    window.addEventListener('paste', handlePaste)
    return () => window.removeEventListener('paste', handlePaste)
  }, [activePasteTarget])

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

  const materialOptions = useMemo(
    () => BREAKDOWN_MATERIALS.map((m) => ({ value: m, label: m })),
    [],
  )

  const categoryOptions = useMemo(
    () => ACCESSORY_CATEGORIES.map((c) => ({ value: c, label: c })),
    [],
  )

  const unitOptions = useMemo(
    () => ACCESSORY_UNITS.map((u) => ({ value: u, label: u })),
    [],
  )

  const projectMeta = useMemo(
    () => ({
      projectName: projectName.trim(),
      projectSubtitle: projectSubtitle.trim(),
      assembledImage,
      assembledNotes: assembledNotes.trim(),
      assemblyCost: Math.max(0, Number(assemblyCost) || 0),
      assemblyLabel: assemblyLabel.trim() || 'Mano de obra / Armado y ensamble',
    }),
    [projectName, projectSubtitle, assembledImage, assembledNotes, assemblyCost, assemblyLabel],
  )

  const combinedItems = useMemo(() => [...pieces, ...accessories], [pieces, accessories])

  const quoteTotals = useMemo(
    () =>
      calculateQuoteTotals({
        items: combinedItems,
        applyVolumeDiscount: false,
        volumeTiers,
        extraDiscountPercent,
        includeIva,
        depositAmount,
        requestedDeposit: Number(requestedDeposit) || 0,
        projectMeta,
      }),
    [
      combinedItems,
      volumeTiers,
      extraDiscountPercent,
      includeIva,
      depositAmount,
      requestedDeposit,
      projectMeta,
    ],
  )

  const previewFolio = editingOrder?.folio || generateOrderFolio(orders, 'impresion-3d')

  const pieceDraftSubtotal =
    Math.max(1, Number(pieceDraft.quantity) || 1) * Math.max(0, Number(pieceDraft.unitPrice) || 0)
  const accDraftSubtotal =
    Math.max(1, Number(accDraft.quantity) || 1) * Math.max(0, Number(accDraft.unitPrice) || 0)

  const handleUploadImage = async (file, target) => {
    if (!file || !file.type.startsWith('image/')) return
    try {
      const maxSide = target === 'assembled' ? 1024 : 760
      const dataUrl = await readImageAsCompressedDataUrl(file, maxSide)
      if (target === 'piece') {
        setPieceDraft((prev) => ({ ...prev, image: dataUrl }))
      } else if (target === 'accessory') {
        setAccDraft((prev) => ({ ...prev, image: dataUrl }))
      } else if (target === 'assembled') {
        setAssembledImage(dataUrl)
      }
    } catch {
      setError('No se pudo procesar la imagen seleccionada.')
    }
  }

  const handleDropZone = async (event, target) => {
    event.preventDefault()
    setDraggingZone('')
    const file = event.dataTransfer?.files?.[0]
    if (file) {
      await handleUploadImage(file, target)
    }
  }

  const buildPieceItemFromDraft = () => ({
    id: pieceDraft.id || createId('piece'),
    itemKind: 'pieza-desglose',
    tumblerId: 'pieza-desglose',
    tumblerName: pieceDraft.name.trim(),
    tumblerImage: pieceDraft.image || '',
    tumblerColor: pieceDraft.colorName.trim() || 'Personalizado',
    tumblerColorId: pieceDraft.colorId || 'custom',
    tumblerColorHex: pieceDraft.colorHex || '#18181b',
    quantity: Math.max(1, Number(pieceDraft.quantity) || 1),
    unitTumblerPrice: Math.max(0, Number(pieceDraft.unitPrice) || 0),
    hasLaserEngraving: false,
    unitEngravingPrice: 0,
    material: pieceDraft.material || 'PLA',
    dimensions: pieceDraft.dimensions.trim(),
    finish: pieceDraft.finish.trim(),
    weightGrams: pieceDraft.weightGrams.trim(),
    printTime: pieceDraft.printTime.trim(),
    specsNotes: pieceDraft.specsNotes.trim(),
  })

  const buildAccessoryItemFromDraft = () => ({
    id: accDraft.id || createId('acc'),
    itemKind: 'accesorio-componente',
    tumblerId: 'accesorio-componente',
    tumblerName: accDraft.name.trim(),
    tumblerImage: accDraft.image || '',
    tumblerColor: accDraft.spec.trim(),
    quantity: Math.max(1, Number(accDraft.quantity) || 1),
    unitLabel: accDraft.unitLabel || 'pza',
    unitTumblerPrice: Math.max(0, Number(accDraft.unitPrice) || 0),
    hasLaserEngraving: false,
    unitEngravingPrice: 0,
    category: accDraft.category || 'Componente',
    specsNotes: accDraft.specsNotes.trim(),
  })

  const handleAddOrUpdatePiece = () => {
    setError('')
    if (!pieceDraft.name.trim()) {
      setError('Escribe el nombre de la pieza antes de agregarla al desglose.')
      return
    }
    const built = buildPieceItemFromDraft()
    setPieces((prev) =>
      pieceDraft.id ? prev.map((p) => (p.id === pieceDraft.id ? built : p)) : [...prev, built],
    )
    setPieceDraft(createBlankPieceDraft())
  }

  const handleEditPiece = (piece) => {
    setPieceDraft({
      id: piece.id,
      name: piece.tumblerName || '',
      quantity: piece.quantity || 1,
      unitPrice: piece.unitTumblerPrice ?? 0,
      image: piece.tumblerImage || '',
      colorId: piece.tumblerColorId || 'custom',
      colorName: piece.tumblerColor || 'Negro',
      colorHex: piece.tumblerColorHex || '#18181b',
      material: piece.material || 'PLA',
      dimensions: piece.dimensions || '',
      finish: piece.finish || '',
      weightGrams: piece.weightGrams || '',
      printTime: piece.printTime || '',
      specsNotes: piece.specsNotes || '',
    })
    setActivePasteTarget('piece')
  }

  const handleDuplicatePiece = (piece) => {
    setPieces((prev) => [
      ...prev,
      { ...piece, id: createId('piece'), tumblerName: `${piece.tumblerName} (copia)` },
    ])
  }

  const handleRemovePiece = (id) => {
    setPieces((prev) => prev.filter((p) => p.id !== id))
    if (pieceDraft.id === id) setPieceDraft(createBlankPieceDraft())
  }

  const handleAddOrUpdateAccessory = () => {
    setError('')
    if (!accDraft.name.trim()) {
      setError('Escribe el nombre del accesorio o componente antes de agregarlo.')
      return
    }
    const built = buildAccessoryItemFromDraft()
    setAccessories((prev) =>
      accDraft.id ? prev.map((a) => (a.id === accDraft.id ? built : a)) : [...prev, built],
    )
    setAccDraft(createBlankAccessoryDraft())
  }

  const handleEditAccessory = (acc) => {
    setAccDraft({
      id: acc.id,
      name: acc.tumblerName || '',
      category: acc.category || 'Componente',
      quantity: acc.quantity || 1,
      unitLabel: acc.unitLabel || 'pza',
      unitPrice: acc.unitTumblerPrice ?? 0,
      spec: acc.tumblerColor || '',
      image: acc.tumblerImage || '',
      specsNotes: acc.specsNotes || '',
    })
    setActivePasteTarget('accessory')
  }

  const handleRemoveAccessory = (id) => {
    setAccessories((prev) => prev.filter((a) => a.id !== id))
    if (accDraft.id === id) setAccDraft(createBlankAccessoryDraft())
  }

  const handleApplyAccessoryPreset = (preset) => {
    setAccDraft((prev) => ({
      ...prev,
      name: preset.name,
      category: preset.category,
      unitLabel: preset.unitLabel,
      spec: preset.spec,
    }))
    setActivePasteTarget('accessory')
  }

  const collectFinalItems = () => {
    const finalPieces = [...pieces]
    if (finalPieces.length === 0 && pieceDraft.name.trim()) {
      finalPieces.push(buildPieceItemFromDraft())
    }
    const finalAccs = [...accessories]
    if (finalAccs.length === 0 && accDraft.name.trim()) {
      finalAccs.push(buildAccessoryItemFromDraft())
    }
    return [...finalPieces, ...finalAccs]
  }

  const buildOrderPayload = (itemsList) => {
    const computedTotals = calculateQuoteTotals({
      items: itemsList,
      applyVolumeDiscount: false,
      volumeTiers,
      extraDiscountPercent,
      includeIva,
      depositAmount,
      requestedDeposit: Number(requestedDeposit) || 0,
      projectMeta,
      paymentLink,
    })

    const nowIso = new Date().toISOString()
    return {
      id: editingOrder?.id || createId('ord'),
      folio: previewFolio,
      sectionId: 'impresion-3d',
      clientId,
      status,
      items: itemsList,
      projectMeta,
      paymentLink: paymentLink.trim(),
      requestedDeposit: computedTotals.requestedDeposit || 0,
      applyVolumeDiscount: false,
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
      setError('Selecciona un cliente o crea uno nuevo antes de guardar la cotización.')
      return
    }
    const finalItems = collectFinalItems()
    if (finalItems.length === 0) {
      setError('Agrega al menos una pieza o accesorio al desglose para generar la cotización.')
      return
    }
    const payload = buildOrderPayload(finalItems)
    onSaveOrder(payload, openQuoteAfter)
  }

  const handleCopyWhatsApp = async () => {
    const finalItems = collectFinalItems()
    if (finalItems.length === 0) {
      setError('Agrega al menos una pieza antes de copiar el resumen para WhatsApp.')
      return
    }
    const tempOrder = buildOrderPayload(finalItems)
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
    const finalItems = collectFinalItems()
    if (finalItems.length === 0) {
      setError('Agrega al menos una pieza antes de enviar el PDF por WhatsApp.')
      return
    }
    const tempOrder = buildOrderPayload(finalItems)
    try {
      await shareQuotePdfViaWhatsApp({
        order: tempOrder,
        client: selectedClient,
        business,
        includeBankDetails: business?.showBankDetailsInQuote !== false,
      })
    } catch {
      handleCopyWhatsApp()
    }
  }

  const handleSetHalfDeposit = () => {
    const pct = Number(business?.defaultDepositPercent) || 50
    const suggested = Math.round(((quoteTotals.total * pct) / 100) * 100) / 100
    setDepositAmount(suggested)
  }

  return (
    <div className="space-y-7">
      {/* Encabezado y Selector de Apartado */}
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
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-sky-500/15 px-2 py-0.5 font-mono text-xs font-bold text-sky-300 ring-1 ring-sky-400/30">
                {previewFolio}
              </span>
              <h2 className="text-lg font-extrabold text-white">
                {editingOrder
                  ? 'Editar Cotización Desglosada'
                  : 'Cotización Desglosada por Pieza y Ensamble'}
              </h2>
            </div>
            <p className="text-xs text-slate-400">
              Cotiza cada pieza con su costo, imagen, color y especificaciones + accesorios/componentes + vista de cómo se vería armada.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {SERVICE_SECTIONS.map((section) => {
            const isCurrent = section.id === 'impresion-3d'
            const clickable = section.active && !editingOrder && Boolean(onSelectSection)
            return (
              <button
                key={section.id}
                type="button"
                disabled={!clickable && !isCurrent}
                onClick={() => clickable && onSelectSection?.(section.id)}
                className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs transition ${
                  isCurrent
                    ? 'border-sky-400/60 bg-sky-500/15 font-bold text-sky-200 shadow-sm shadow-sky-500/10'
                    : section.active
                      ? clickable
                        ? 'cursor-pointer border-slate-700 bg-slate-900/80 font-semibold text-slate-200 hover:border-amber-500/50 hover:text-amber-200'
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

      {pasteNotice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-300">
          <Check className="h-4 w-4" />
          <span>{pasteNotice}</span>
        </div>
      )}

      {/* Paso 1: Cliente y Proyecto */}
      <section className="studio-card rounded-2xl p-6 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-amber-400">
              1. Cliente y Proyecto Final
            </h3>
            <p className="text-xs text-slate-400">
              Asigna la cotización a una carpeta de cliente y nombra la pieza o proyecto completo.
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
            <Label>Carpeta de cliente *</Label>
            <Select
              value={clientId}
              onValueChange={setClientId}
              options={clientOptions}
              placeholder="— Primero crea un cliente —"
            />
          </div>

          <div className="space-y-1.5">
            <Label>Estatus del pedido</Label>
            <Select value={status} onValueChange={setStatus} options={statusOptions} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 pt-1">
          <div className="space-y-1.5">
            <Label>Nombre del proyecto / pieza final armada</Label>
            <Input
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="Ej. Lámpara Luna 3D con Base LED / Casco Cosplay / Prototipo Mecánico"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Descripción o resumen general (opcional)</Label>
            <Input
              value={projectSubtitle}
              onChange={(e) => setProjectSubtitle(e.target.value)}
              placeholder="Ej. Ensamble completo de 4 piezas impresas + módulo LED y tornillería"
            />
          </div>
        </div>
      </section>

      {/* Paso 2: Desglose por Pieza */}
      <section
        onClick={() => setActivePasteTarget('piece')}
        className={`studio-card rounded-2xl p-6 sm:p-7 space-y-6 transition ${
          activePasteTarget === 'piece' ? 'ring-1 ring-amber-400/25' : ''
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Box className="h-4 w-4 text-amber-400" />
              <h3 className="text-sm font-bold uppercase tracking-wider text-amber-400">
                2. Desglose por Pieza (Costo, Imagen, Color y Especificaciones)
              </h3>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Agrega cada pieza que conforma el producto final. Puedes subir, arrastrar o pegar (Ctrl+V) su imagen.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {pieceDraft.id && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPieceDraft(createBlankPieceDraft())}
              >
                Cancelar edición
              </Button>
            )}
            <Badge variant="mono">
              {pieces.length} {pieces.length === 1 ? 'pieza' : 'piezas'} ·{' '}
              {formatMXN(quoteTotals.piecesSubtotal)}
            </Badge>
          </div>
        </div>

        {/* Formulario de captura de una pieza */}
        <div className="studio-well rounded-2xl p-4 sm:p-5 space-y-4 border-l-2 border-l-amber-400">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Imagen de la pieza */}
            <div className="lg:col-span-4 space-y-2">
              <div className="flex items-center justify-between">
                <Label>Imagen de la pieza</Label>
                {activePasteTarget === 'piece' && (
                  <span className="text-[10px] font-semibold text-amber-300/80">
                    Ctrl+V activo aquí
                  </span>
                )}
              </div>
              <input
                ref={pieceFileRef}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) handleUploadImage(file, 'piece')
                  e.target.value = ''
                }}
                className="hidden"
              />
              <div
                onDragOver={(e) => {
                  e.preventDefault()
                  setDraggingZone('piece')
                }}
                onDragLeave={() => setDraggingZone('')}
                onDrop={(e) => handleDropZone(e, 'piece')}
                className={`relative flex min-h-[190px] flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed p-3 text-center transition ${
                  draggingZone === 'piece'
                    ? 'border-amber-400 bg-amber-500/15'
                    : 'border-slate-700 bg-slate-950/75 hover:border-amber-500/50'
                }`}
              >
                {pieceDraft.image ? (
                  <>
                    <img
                      src={pieceDraft.image}
                      alt={pieceDraft.name || 'Vista pieza'}
                      className="max-h-40 w-full rounded-lg object-contain"
                    />
                    <div className="mt-2.5 flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => pieceFileRef.current?.click()}
                      >
                        <ImagePlus className="h-3.5 w-3.5" />
                        Cambiar
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => setPieceDraft((prev) => ({ ...prev, image: '' }))}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Quitar
                      </Button>
                    </div>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => pieceFileRef.current?.click()}
                    className="flex flex-col items-center gap-2 text-xs text-slate-400 hover:text-amber-300"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
                      <ImagePlus className="h-5 w-5" />
                    </div>
                    <span className="font-bold text-slate-200">Subir / Arrastrar imagen</span>
                    <span className="text-[11px] text-slate-500">
                      Render, captura CAD o foto (también Ctrl+V)
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* Datos principales y especificaciones de la pieza */}
            <div className="lg:col-span-8 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                <div className="sm:col-span-6 space-y-1.5">
                  <Label>Nombre de la pieza *</Label>
                  <Input
                    value={pieceDraft.name}
                    onChange={(e) => setPieceDraft((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder="Ej. Base principal / Carcasa frontal / Engrane"
                  />
                </div>

                <div className="sm:col-span-3 space-y-1.5">
                  <Label>Cantidad</Label>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setPieceDraft((prev) => ({
                          ...prev,
                          quantity: Math.max(1, (Number(prev.quantity) || 1) - 1),
                        }))
                      }
                      className="flex h-10 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-950 text-slate-200 hover:bg-slate-800"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <Input
                      type="number"
                      min={1}
                      value={pieceDraft.quantity}
                      onChange={(e) =>
                        setPieceDraft((prev) => ({
                          ...prev,
                          quantity: Math.max(1, Number(e.target.value) || 1),
                        }))
                      }
                      className="text-center font-bold"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setPieceDraft((prev) => ({
                          ...prev,
                          quantity: (Number(prev.quantity) || 1) + 1,
                        }))
                      }
                      className="flex h-10 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-950 text-slate-200 hover:bg-slate-800"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="sm:col-span-3 space-y-1.5">
                  <Label>Costo unitario (MXN) *</Label>
                  <Input
                    type="number"
                    min={0}
                    step="1"
                    value={pieceDraft.unitPrice}
                    onChange={(e) =>
                      setPieceDraft((prev) => ({
                        ...prev,
                        unitPrice: Math.max(0, Number(e.target.value) || 0),
                      }))
                    }
                    className="font-mono font-bold"
                  />
                </div>
              </div>

              {/* Selector de Color */}
              <div className="space-y-2 rounded-xl border border-white/[0.06] bg-slate-950/60 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label className="text-[11px] text-slate-300">
                    Color de la pieza:{' '}
                    <span className="font-bold text-amber-300">{pieceDraft.colorName}</span>
                  </Label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={
                        pieceDraft.colorHex === 'transparent' ? '#cbd5e1' : pieceDraft.colorHex || '#18181b'
                      }
                      onChange={(e) =>
                        setPieceDraft((prev) => ({
                          ...prev,
                          colorId: 'custom',
                          colorHex: e.target.value,
                        }))
                      }
                      className="h-7 w-7 cursor-pointer rounded-md border border-slate-700 bg-transparent"
                      title="Elegir tono personalizado"
                    />
                    <input
                      type="text"
                      value={pieceDraft.colorName}
                      onChange={(e) =>
                        setPieceDraft((prev) => ({
                          ...prev,
                          colorName: e.target.value,
                        }))
                      }
                      placeholder="Nombre del color..."
                      className="w-40 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-white focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {FILAMENT_COLORS.map((col) => {
                    const active = pieceDraft.colorId === col.id
                    return (
                      <button
                        key={col.id}
                        type="button"
                        onClick={() =>
                          setPieceDraft((prev) => ({
                            ...prev,
                            colorId: col.id,
                            colorName: col.label,
                            colorHex: col.hex === 'transparent' ? '#e2e8f0' : col.hex,
                          }))
                        }
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                          active
                            ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                            : 'border-slate-800 bg-slate-900/90 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <span
                          className="h-3 w-3 rounded-full border border-white/30"
                          style={{
                            backgroundColor:
                              col.hex === 'transparent' ? 'rgba(226,232,240,0.35)' : col.hex,
                          }}
                        />
                        <span>{col.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Especificaciones técnicas */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-1.5">
                  <Label>Material</Label>
                  <Select
                    value={pieceDraft.material}
                    onValueChange={(val) => setPieceDraft((prev) => ({ ...prev, material: val }))}
                    options={materialOptions}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Dimensiones / Escala</Label>
                  <Input
                    value={pieceDraft.dimensions}
                    onChange={(e) =>
                      setPieceDraft((prev) => ({ ...prev, dimensions: e.target.value }))
                    }
                    placeholder="Ej. 14 × 9 × 5 cm"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Acabado / Relleno</Label>
                  <Input
                    value={pieceDraft.finish}
                    onChange={(e) => setPieceDraft((prev) => ({ ...prev, finish: e.target.value }))}
                    placeholder="Ej. 0.2mm · 20% · Mate"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Peso / Tiempo (opc.)</Label>
                  <Input
                    value={pieceDraft.weightGrams}
                    onChange={(e) =>
                      setPieceDraft((prev) => ({ ...prev, weightGrams: e.target.value }))
                    }
                    placeholder="Ej. 95g · 3h 40m"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Especificaciones adicionales / Notas técnicas de la pieza</Label>
                <Input
                  value={pieceDraft.specsNotes}
                  onChange={(e) =>
                    setPieceDraft((prev) => ({ ...prev, specsNotes: e.target.value }))
                  }
                  placeholder="Ej. Pared reforzada 3 perímetros, alojamiento para imanes de 8mm, lijado fino..."
                />
              </div>
            </div>
          </div>

          {/* Barra inferior del borrador de pieza */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-3.5">
            <div>
              <p className="text-xs text-slate-400">
                Subtotal de esta pieza ({pieceDraft.quantity}{' '}
                {Number(pieceDraft.quantity) === 1 ? 'pza' : 'pzas'})
              </p>
              <p className="font-display text-lg font-extrabold tabular-nums text-white">
                {formatMXN(pieceDraftSubtotal)}
              </p>
            </div>
            <Button onClick={handleAddOrUpdatePiece}>
              <Plus className="h-4 w-4" />
              {pieceDraft.id ? 'Actualizar pieza' : 'Agregar pieza al desglose'}
            </Button>
          </div>
        </div>

        {/* Lista de piezas agregadas */}
        {pieces.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-800 bg-slate-950/40 p-6 text-center">
            <p className="text-sm font-semibold text-slate-300">
              Aún no agregas piezas al desglose
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Llena arriba el nombre, imagen, color, especificaciones y costo de la primera pieza, y presiona{' '}
              <strong className="text-amber-300">“Agregar pieza al desglose”</strong>.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {pieces.map((piece, idx) => {
              const calc = calculateItemTotals(piece)
              return (
                <div
                  key={piece.id}
                  className="flex flex-col gap-3.5 rounded-xl border border-slate-800 bg-slate-950/80 p-3.5 sm:flex-row sm:items-center"
                >
                  <div className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/[0.08] bg-slate-900 p-1.5">
                    {piece.tumblerImage ? (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenImageLightbox?.({
                            image: piece.tumblerImage,
                            title: `Pieza #${idx + 1}: ${piece.tumblerName}`,
                            downloadName: `pieza-${idx + 1}.png`,
                          })
                        }
                        className="group relative h-full w-full"
                        title="Ampliar imagen de pieza"
                      >
                        <img
                          src={piece.tumblerImage}
                          alt={piece.tumblerName}
                          className="h-full w-full object-contain"
                        />
                        <span className="absolute right-1 bottom-1 rounded bg-slate-950/80 p-1 text-amber-300 opacity-0 transition group-hover:opacity-100">
                          <Maximize2 className="h-3 w-3" />
                        </span>
                      </button>
                    ) : (
                      <Box className="h-8 w-8 text-slate-600" />
                    )}
                    <span className="absolute top-1 left-1 rounded-md bg-slate-950/90 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                      #{idx + 1}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-extrabold text-white">
                          {piece.quantity}x {piece.tumblerName}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px]">
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-slate-900 px-2 py-0.5 font-semibold text-slate-200">
                            <span
                              className="h-2.5 w-2.5 rounded-full border border-white/30"
                              style={{ backgroundColor: piece.tumblerColorHex || '#18181b' }}
                            />
                            {piece.tumblerColor || 'Color estándar'}
                          </span>
                          {piece.material && (
                            <span className="rounded-full bg-sky-500/15 px-2 py-0.5 font-semibold text-sky-300">
                              {piece.material}
                            </span>
                          )}
                          {piece.dimensions && (
                            <span className="rounded-full bg-slate-800 px-2 py-0.5 text-slate-300">
                              {piece.dimensions}
                            </span>
                          )}
                          {piece.finish && (
                            <span className="rounded-full bg-slate-800 px-2 py-0.5 text-slate-300">
                              {piece.finish}
                            </span>
                          )}
                          {piece.weightGrams && (
                            <span className="rounded-full bg-slate-800 px-2 py-0.5 text-slate-400">
                              {piece.weightGrams}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="text-right tabular-nums">
                        <p className="text-base font-extrabold text-emerald-400">
                          {formatMXN(calc.lineSubtotal)}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {formatMXN(calc.unitTumblerPrice)} c/u
                        </p>
                      </div>
                    </div>

                    {piece.specsNotes && (
                      <p className="text-xs text-slate-400">{piece.specsNotes}</p>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleEditPiece(piece)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:bg-slate-800"
                      >
                        <Pencil className="h-3 w-3" />
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicatePiece(piece)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:bg-slate-800"
                      >
                        <CopyPlus className="h-3 w-3" />
                        Duplicar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemovePiece(piece.id)}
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
      </section>

      {/* Paso 3 (Abajo): Accesorios o Componentes para Completar la Pieza Final */}
      <section
        onClick={() => setActivePasteTarget('accessory')}
        className={`studio-card rounded-2xl p-6 sm:p-7 space-y-5 transition ${
          activePasteTarget === 'accessory' ? 'ring-1 ring-sky-400/25' : ''
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Wrench className="h-4 w-4 text-sky-400" />
              <h3 className="text-sm font-bold uppercase tracking-wider text-sky-300">
                3. Accesorios y Componentes Requeridos para Completar la Pieza Final
              </h3>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Tornillería, imanes, módulos LED, chips NFC, pintura, pegamento, rodamientos, empaque u otros insumos necesarios.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {accDraft.id && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setAccDraft(createBlankAccessoryDraft())}
              >
                Cancelar edición
              </Button>
            )}
            <Badge variant="mono">
              {accessories.length} {accessories.length === 1 ? 'accesorio' : 'accesorios'} ·{' '}
              {formatMXN(quoteTotals.accessoriesSubtotal)}
            </Badge>
          </div>
        </div>

        {/* Sugerencias rápidas de accesorios */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold text-slate-400 mr-1">Atajos rápidos:</span>
          {QUICK_ACCESSORY_PRESETS.map((preset) => (
            <button
              key={preset.name}
              type="button"
              onClick={() => handleApplyAccessoryPreset(preset)}
              className="rounded-full border border-slate-700/90 bg-slate-950/70 px-2.5 py-1 text-[11px] font-semibold text-slate-300 transition hover:border-sky-400/50 hover:bg-sky-500/10 hover:text-sky-200"
            >
              + {preset.name}
            </button>
          ))}
        </div>

        {/* Formulario de captura de accesorio */}
        <div className="studio-well rounded-2xl p-4 sm:p-5 space-y-4 border-l-2 border-l-sky-400">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Imagen opcional del accesorio */}
            <div className="lg:col-span-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <Label>Imagen (opcional)</Label>
                {activePasteTarget === 'accessory' && (
                  <span className="text-[10px] font-semibold text-sky-300/80">Ctrl+V</span>
                )}
              </div>
              <input
                ref={accessoryFileRef}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) handleUploadImage(file, 'accessory')
                  e.target.value = ''
                }}
                className="hidden"
              />
              <div
                onDragOver={(e) => {
                  e.preventDefault()
                  setDraggingZone('accessory')
                }}
                onDragLeave={() => setDraggingZone('')}
                onDrop={(e) => handleDropZone(e, 'accessory')}
                className={`flex min-h-[126px] flex-col items-center justify-center rounded-xl border border-dashed p-2.5 text-center transition ${
                  draggingZone === 'accessory'
                    ? 'border-sky-400 bg-sky-500/15'
                    : 'border-slate-700 bg-slate-950/75 hover:border-sky-400/50'
                }`}
              >
                {accDraft.image ? (
                  <div className="space-y-2">
                    <img
                      src={accDraft.image}
                      alt={accDraft.name || 'Accesorio'}
                      className="mx-auto max-h-20 rounded object-contain"
                    />
                    <div className="flex justify-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => accessoryFileRef.current?.click()}
                        className="rounded-lg border border-slate-700 px-2 py-0.5 text-[10px] font-semibold text-slate-200 hover:bg-slate-800"
                      >
                        Cambiar
                      </button>
                      <button
                        type="button"
                        onClick={() => setAccDraft((prev) => ({ ...prev, image: '' }))}
                        className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[10px] font-semibold text-rose-300"
                      >
                        Quitar
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => accessoryFileRef.current?.click()}
                    className="flex flex-col items-center gap-1 text-[11px] text-slate-400 hover:text-sky-300"
                  >
                    <ImagePlus className="h-5 w-5 text-sky-400" />
                    <span className="font-semibold text-slate-300">Subir imagen</span>
                    <span className="text-[10px] text-slate-500">Opcional</span>
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-9 space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                <div className="sm:col-span-5 space-y-1.5">
                  <Label>Nombre del accesorio / componente *</Label>
                  <Input
                    value={accDraft.name}
                    onChange={(e) => setAccDraft((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder="Ej. Imanes Neodimio 8×3mm / Tira LED USB"
                  />
                </div>
                <div className="sm:col-span-3 space-y-1.5">
                  <Label>Categoría</Label>
                  <Select
                    value={accDraft.category}
                    onValueChange={(val) => setAccDraft((prev) => ({ ...prev, category: val }))}
                    options={categoryOptions}
                  />
                </div>
                <div className="sm:col-span-2 space-y-1.5">
                  <Label>Cantidad</Label>
                  <Input
                    type="number"
                    min={1}
                    value={accDraft.quantity}
                    onChange={(e) =>
                      setAccDraft((prev) => ({
                        ...prev,
                        quantity: Math.max(1, Number(e.target.value) || 1),
                      }))
                    }
                    className="text-center font-bold"
                  />
                </div>
                <div className="sm:col-span-2 space-y-1.5">
                  <Label>Unidad</Label>
                  <Select
                    value={accDraft.unitLabel}
                    onValueChange={(val) => setAccDraft((prev) => ({ ...prev, unitLabel: val }))}
                    options={unitOptions}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                <div className="sm:col-span-3 space-y-1.5">
                  <Label>Costo unitario (MXN) *</Label>
                  <Input
                    type="number"
                    min={0}
                    step="1"
                    value={accDraft.unitPrice}
                    onChange={(e) =>
                      setAccDraft((prev) => ({
                        ...prev,
                        unitPrice: Math.max(0, Number(e.target.value) || 0),
                      }))
                    }
                    className="font-mono font-bold"
                  />
                </div>
                <div className="sm:col-span-5 space-y-1.5">
                  <Label>Especificación / Color / Medida</Label>
                  <Input
                    value={accDraft.spec}
                    onChange={(e) => setAccDraft((prev) => ({ ...prev, spec: e.target.value }))}
                    placeholder="Ej. Luz cálida 3000K / Acero inox / N52"
                  />
                </div>
                <div className="sm:col-span-4 space-y-1.5">
                  <Label>Notas (opcional)</Label>
                  <Input
                    value={accDraft.specsNotes}
                    onChange={(e) =>
                      setAccDraft((prev) => ({ ...prev, specsNotes: e.target.value }))
                    }
                    placeholder="Ej. Ya incluido e instalado"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-3">
            <p className="text-xs text-slate-400">
              Subtotal accesorio:{' '}
              <strong className="font-mono text-sm text-white">
                {formatMXN(accDraftSubtotal)}
              </strong>
            </p>
            <Button variant="secondary" onClick={handleAddOrUpdateAccessory}>
              <Plus className="h-4 w-4 text-sky-400" />
              {accDraft.id ? 'Actualizar accesorio' : 'Agregar accesorio / componente'}
            </Button>
          </div>
        </div>

        {/* Lista de accesorios agregados */}
        {accessories.length > 0 && (
          <div className="space-y-2.5">
            {accessories.map((acc, idx) => {
              const calc = calculateItemTotals(acc)
              return (
                <div
                  key={acc.id}
                  className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-950/75 p-3 sm:flex-row sm:items-center"
                >
                  <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/[0.08] bg-slate-900 p-1">
                    {acc.tumblerImage ? (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenImageLightbox?.({
                            image: acc.tumblerImage,
                            title: `Accesorio: ${acc.tumblerName}`,
                            downloadName: `accesorio-${idx + 1}.png`,
                          })
                        }
                        className="h-full w-full"
                      >
                        <img
                          src={acc.tumblerImage}
                          alt={acc.tumblerName}
                          className="h-full w-full object-contain"
                        />
                      </button>
                    ) : (
                      <Package className="h-5 w-5 text-sky-400/70" />
                    )}
                    <span className="absolute top-0.5 left-0.5 rounded bg-slate-950/90 px-1 font-mono text-[9px] font-bold text-sky-300">
                      A{idx + 1}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-white">
                          {acc.quantity} {acc.unitLabel || 'pza'} · {acc.tumblerName}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                          {acc.category && (
                            <span className="rounded bg-sky-500/15 px-1.5 py-0.5 font-semibold text-sky-300">
                              {acc.category}
                            </span>
                          )}
                          {acc.tumblerColor && <span className="text-slate-300">{acc.tumblerColor}</span>}
                          {acc.specsNotes && <span>· {acc.specsNotes}</span>}
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-right tabular-nums">
                          <p className="text-sm font-extrabold text-emerald-400">
                            {formatMXN(calc.lineSubtotal)}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            {formatMXN(calc.unitTumblerPrice)} / {acc.unitLabel || 'pza'}
                          </p>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleEditAccessory(acc)}
                            className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:bg-slate-800"
                            title="Editar accesorio"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveAccessory(acc.id)}
                            className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20"
                            title="Quitar accesorio"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Paso 4 + Resumen Financiero */}
      <section className="grid grid-cols-1 gap-7 xl:grid-cols-12">
        {/* Izquierda: Cómo se vería armada (Pieza final ensamblada) */}
        <div
          onClick={() => setActivePasteTarget('assembled')}
          className={`studio-card rounded-2xl p-6 sm:p-7 space-y-5 xl:col-span-7 transition ${
            activePasteTarget === 'assembled' ? 'ring-1 ring-emerald-400/25' : ''
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-emerald-400" />
                <h3 className="text-sm font-bold uppercase tracking-wider text-emerald-300">
                  4. Vista de Cómo Se Vería Armada (Pieza Final Ensamblada)
                </h3>
              </div>
              <p className="mt-0.5 text-xs text-slate-400">
                Sube el render, mockup o fotografía de referencia del ensamble terminado. Se incluirá destacada en la cotización y PDF.
              </p>
            </div>
            {activePasteTarget === 'assembled' && (
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                Ctrl+V activo aquí
              </span>
            )}
          </div>

          <input
            ref={assembledFileRef}
            type="file"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) handleUploadImage(file, 'assembled')
              e.target.value = ''
            }}
            className="hidden"
          />

          <div
            onDragOver={(e) => {
              e.preventDefault()
              setDraggingZone('assembled')
            }}
            onDragLeave={() => setDraggingZone('')}
            onDrop={(e) => handleDropZone(e, 'assembled')}
            className={`relative flex min-h-[260px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed p-4 text-center transition ${
              draggingZone === 'assembled'
                ? 'border-emerald-400 bg-emerald-500/15'
                : 'border-slate-700 bg-slate-950/75 hover:border-emerald-400/50'
            }`}
          >
            {assembledImage ? (
              <div className="w-full space-y-3">
                <button
                  type="button"
                  onClick={() =>
                    onOpenImageLightbox?.({
                      image: assembledImage,
                      title: `Cómo se vería armada — ${projectName || previewFolio}`,
                      downloadName: `pieza-armada-${previewFolio}.png`,
                    })
                  }
                  className="group relative mx-auto block overflow-hidden rounded-xl border border-white/10 bg-slate-900/90"
                >
                  <img
                    src={assembledImage}
                    alt="Vista de la pieza final armada"
                    className="mx-auto max-h-72 w-auto object-contain"
                  />
                  <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-lg bg-slate-950/85 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
                    <Maximize2 className="h-3 w-3" />
                    Ampliar
                  </span>
                </button>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => assembledFileRef.current?.click()}
                  >
                    <ImagePlus className="h-3.5 w-3.5" />
                    Cambiar imagen armada
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => setAssembledImage('')}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Quitar
                  </Button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => assembledFileRef.current?.click()}
                className="flex flex-col items-center gap-2.5 text-xs text-slate-400 hover:text-emerald-300"
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
                  <ImagePlus className="h-7 w-7" />
                </div>
                <span className="text-sm font-bold text-slate-100">
                  Subir o arrastrar imagen de la pieza armada
                </span>
                <span className="max-w-sm text-[11px] text-slate-500">
                  Muestra al cliente exactamente cómo lucirá la pieza final una vez ensamblada con sus accesorios (también puedes pegar con Ctrl+V).
                </span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Notas del armado / acabado final</Label>
              <textarea
                rows={2}
                value={assembledNotes}
                onChange={(e) => setAssembledNotes(e.target.value)}
                placeholder="Ej. Se entrega totalmente ensamblada, con imanes y LED instalados, probada y lista para usar..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Concepto de armado / mano de obra (opcional)</Label>
              <Input
                value={assemblyLabel}
                onChange={(e) => setAssemblyLabel(e.target.value)}
                placeholder="Ej. Armado, pegado y prueba final"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Costo extra de armado / ensamble (MXN)</Label>
              <Input
                type="number"
                min={0}
                step="1"
                value={assemblyCost}
                onChange={(e) => setAssemblyCost(Math.max(0, Number(e.target.value) || 0))}
                className="font-mono font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 border-t border-slate-800 pt-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Fecha estimada de entrega</Label>
              <Input
                type="date"
                value={deliveryDate}
                onChange={(e) => setDeliveryDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Notas generales del pedido</Label>
              <Input
                value={generalNotes}
                onChange={(e) => setGeneralNotes(e.target.value)}
                placeholder="Empaque, envío, entrega en taller, factura..."
              />
            </div>
          </div>
        </div>

        {/* Derecha: Resumen Desglosado y Precio Neto */}
        <div className="studio-card rounded-2xl p-6 sm:p-7 xl:col-span-5 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold uppercase tracking-wider text-amber-400">
                Resumen Desglosado y Precio Neto
              </h3>
              <Badge variant="mono">MXN</Badge>
            </div>

            <div className="space-y-2.5 text-sm tabular-nums">
              <div className="flex items-center justify-between text-slate-300">
                <span>
                  Piezas desglosadas ({quoteTotals.piecesUnits}{' '}
                  {quoteTotals.piecesUnits === 1 ? 'pza' : 'pzas'})
                </span>
                <span className="font-semibold text-white">
                  {formatMXN(quoteTotals.piecesSubtotal)}
                </span>
              </div>

              <div className="flex items-center justify-between text-slate-300">
                <span>
                  Accesorios / Componentes ({quoteTotals.accessoriesUnits}{' '}
                  {quoteTotals.accessoriesUnits === 1 ? 'pza' : 'pzas'})
                </span>
                <span className="font-semibold text-white">
                  {formatMXN(quoteTotals.accessoriesSubtotal)}
                </span>
              </div>

              {quoteTotals.assemblyCost > 0 && (
                <div className="flex items-center justify-between text-slate-300">
                  <span className="truncate pr-2">{projectMeta.assemblyLabel}</span>
                  <span className="font-semibold text-white">
                    {formatMXN(quoteTotals.assemblyCost)}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between border-t border-white/[0.08] pt-2.5 text-xs text-slate-400">
                <span>Subtotal desglosado</span>
                <span className="font-bold text-slate-200">{formatMXN(quoteTotals.subtotal)}</span>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="space-y-1">
                  <Label className="text-[11px] text-slate-400">Descuento (%)</Label>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    value={extraDiscountPercent}
                    onChange={(e) =>
                      setExtraDiscountPercent(
                        Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                      )
                    }
                    className="h-9"
                  />
                </div>

                <div className="flex flex-col justify-end">
                  <div className="studio-well flex h-9 items-center justify-between rounded-xl px-3 text-xs text-slate-200">
                    <label htmlFor="bd-iva-switch" className="cursor-pointer">
                      Incluir IVA 16%
                    </label>
                    <Switch
                      id="bd-iva-switch"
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

              <div className="flex items-center justify-between rounded-xl border border-amber-400/30 bg-gradient-to-r from-amber-500/15 via-amber-500/5 to-transparent px-4 py-3.5">
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-amber-300">
                    Precio Neto Total
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Pieza armada completa
                  </span>
                </div>
                <span className="font-display text-2xl font-extrabold tabular-nums text-amber-300">
                  {formatMXN(quoteTotals.total)}
                </span>
              </div>

              {/* Adelanto solicitado ($) para el PDF / Mercado Pago */}
              <div className="rounded-xl border border-amber-500/25 bg-amber-500/[0.06] p-3.5 space-y-2">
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
                  Si pones un monto aquí, ese será el adelanto que saldrá en el PDF y en el QR de Mercado Pago (en vez del 50%).
                </p>
              </div>

              {/* Anticipo ya pagado y saldo */}
              <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5 space-y-2">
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
          </div>

          <div className="mt-6 space-y-2.5">
            <Button size="lg" onClick={() => handlePersistOrder(true)} className="w-full">
              <Printer className="h-4 w-4" />
              Guardar y Ver Cotización PDF
            </Button>

            <div className="grid grid-cols-2 gap-2.5">
              <Button variant="secondary" onClick={() => handlePersistOrder(false)}>
                <Save className="h-4 w-4" />
                Solo guardar
              </Button>

              <Button variant="success" onClick={handleSendDirectWhatsApp}>
                <MessageCircle className="h-4 w-4" />
                PDF WhatsApp
              </Button>
            </div>

            <Button variant="outline" size="sm" onClick={handleCopyWhatsApp} className="w-full">
              {copiedWhatsApp ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  Resumen copiado para WhatsApp
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copiar desglose en texto para WhatsApp
                </>
              )}
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}
