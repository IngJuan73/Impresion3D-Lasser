import { useEffect, useState } from 'react'
import {
  Box,
  Check,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  Landmark,
  Link2,
  Loader2,
  MessageCircle,
  Package,
  Printer,
  Puzzle,
  QrCode,
  Sparkles,
  UserCheck,
  Wrench,
  X,
} from 'lucide-react'
import BrandLogo from './BrandLogo'
import ColoredTumblerImage from './ColoredTumblerImage'
import {
  MercadoPagoLogo,
  MercadoPagoMethodsRow,
  ScotiabankLogo,
  SpeiLogo,
} from './PaymentLogos'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import {
  getEngravingFontMeta,
  getEngravingPositionLabel,
  getStatusMeta,
} from '../data/catalog'
import {
  generateQuotePdfFile,
  shareQuotePdfViaWhatsApp,
  triggerFileDownload,
} from '../lib/generateQuotePdf'
import {
  buildBankBridgeUrl,
  generateQrDataUrl,
  getEffectiveCardPaymentUrl,
  isBankBridgeEnabled,
} from '../lib/bankBridge'
import { copyTextToClipboard } from '../lib/clipboard'
import { isMercadoPagoRuntimeEnabled } from '../lib/mercadoPago'
import {
  buildWhatsAppQuoteText,
  calculateItemTotals,
  formatCleanDesignName,
  formatMXN,
  getItemBreakdownLabels,
  getQuoteTermsNote,
  getSummaryRowLabels,
  is3DQuoteOrder,
  isBreakdownOrder,
  splitBreakdownItems,
} from '../lib/pricing'

function formatClabeReadable(rawClabe) {
  const digits = String(rawClabe || '').replace(/\D/g, '')
  if (digits.length === 18) {
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6, 10)} ${digits.slice(10, 14)} ${digits.slice(14, 18)}`
  }
  return rawClabe || ''
}

function formatUnitsLabel(count) {
  return `${count} ${count === 1 ? 'pza' : 'pzas'}`
}

function formatDateLong(dateObj) {
  return dateObj.toLocaleDateString('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export default function QuotePrintModal({
  order,
  client,
  business,
  onClose,
  onUpdateRequestedDeposit,
}) {
  const [copied, setCopied] = useState(false)
  const [copiedClabe, setCopiedClabe] = useState(false)
  const [copiedBridge, setCopiedBridge] = useState(false)
  const [includeBankInPdf, setIncludeBankInPdf] = useState(true)
  const [busyAction, setBusyAction] = useState('') // 'whatsapp' | 'pdf' | ''
  const [waHint, setWaHint] = useState('')
  const [qrDataUrl, setQrDataUrl] = useState('')
  const [customAdvanceInput, setCustomAdvanceInput] = useState(() => {
    const existingReq = Number(order?.requestedDeposit ?? order?.totals?.requestedDeposit ?? 0)
    return existingReq > 0 ? String(existingReq) : ''
  })
  const [advanceSavedToast, setAdvanceSavedToast] = useState(false)

  useEffect(() => {
    if (order) {
      const existingReq = Number(order.requestedDeposit ?? order.totals?.requestedDeposit ?? 0)
      setCustomAdvanceInput(existingReq > 0 ? String(existingReq) : '')
      setAdvanceSavedToast(false)
    }
  }, [order?.id, order?.requestedDeposit, order?.totals?.requestedDeposit])

  const parsedCustomAdvance = Math.max(0, Number(customAdvanceInput) || 0)
  const clampedCustomAdvance =
    order && parsedCustomAdvance > 0
      ? Math.min(Number(order.totals?.total || 0), Math.round(parsedCustomAdvance * 100) / 100)
      : 0

  const effectiveOrder = order
    ? {
        ...order,
        requestedDeposit: clampedCustomAdvance,
        totals: {
          ...(order.totals || {}),
          ...(clampedCustomAdvance > 0
            ? { requestedDeposit: clampedCustomAdvance }
            : { requestedDeposit: 0 }),
        },
      }
    : null

  const bankBridgeUrl =
    effectiveOrder && isBankBridgeEnabled(business)
      ? buildBankBridgeUrl({ order: effectiveOrder, client, business })
      : ''
  const effectiveCardUrl = effectiveOrder ? getEffectiveCardPaymentUrl(effectiveOrder, business) : ''
  const mpAutoEnabled = isMercadoPagoRuntimeEnabled()
  const hasCardPayment = Boolean(effectiveCardUrl || mpAutoEnabled)

  useEffect(() => {
    let active = true
    if (!bankBridgeUrl) {
      setQrDataUrl('')
      return
    }
    generateQrDataUrl(bankBridgeUrl, 240).then((url) => {
      if (active) setQrDataUrl(url)
    })
    return () => {
      active = false
    }
  }, [bankBridgeUrl])

  useEffect(() => {
    if (order) {
      setIncludeBankInPdf(business?.showBankDetailsInQuote !== false)
    }
  }, [order, business?.showBankDetailsInQuote])

  useEffect(() => {
    if (!order) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [order, onClose])

  if (!order) return null

  const hasBankInfo = Boolean(business?.bankClabe || business?.bankHolder || business?.bankName)
  const showBankDetails = includeBankInPdf && hasBankInfo

  const statusMeta = getStatusMeta(order.status)
  const createdDate = new Date(order.createdAt)
  const validityDays = Number(business?.quoteValidityDays) || 7
  const validUntil = new Date(createdDate.getTime() + validityDays * 24 * 60 * 60 * 1000)
  const isPaidOff = (order.totals?.balanceDue || 0) <= 0
  const breakdownOrder = isBreakdownOrder(order)
  const is3DOrder = is3DQuoteOrder(order)
  const termsNote = getQuoteTermsNote(order, business)
  const projectMeta = order.projectMeta || order.totals?.projectMeta || {}
  const { pieces: breakdownPieces, accessories: breakdownAccessories } = breakdownOrder
    ? splitBreakdownItems(order.items || [])
    : { pieces: [], accessories: [] }
  const summaryLabels = getSummaryRowLabels(order.items)
  const defaultHalfDeposit = Math.round(
    (order.totals.total * (Number(business?.defaultDepositPercent) || 50)) / 100,
  )
  const hasRecordedDeposit = (order.totals.depositAmount || 0) > 0
  const hasCustomAdvance = !hasRecordedDeposit && clampedCustomAdvance > 0
  const suggestedDeposit = hasRecordedDeposit
    ? order.totals.depositAmount
    : hasCustomAdvance
      ? clampedCustomAdvance
      : defaultHalfDeposit
  const remainingAfterAdvance = hasRecordedDeposit
    ? order.totals.balanceDue
    : Math.max(0, Math.round((order.totals.total - suggestedDeposit) * 100) / 100)

  const handleSaveCustomAdvance = () => {
    if (!order || !onUpdateRequestedDeposit) return
    onUpdateRequestedDeposit(order.id, clampedCustomAdvance)
    setAdvanceSavedToast(true)
    window.setTimeout(() => setAdvanceSavedToast(false), 2000)
  }

  const handleCopyClabe = async () => {
    if (!business?.bankClabe) return
    const cleanClabe = String(business.bankClabe).replace(/\s+/g, '')
    const ok = await copyTextToClipboard(cleanClabe)
    if (ok) {
      setCopiedClabe(true)
      setTimeout(() => setCopiedClabe(false), 2000)
    } else {
      window.prompt('CLABE interbancaria:', cleanClabe)
    }
  }

  const handleCopyBridgeLink = async () => {
    if (!bankBridgeUrl) return
    const ok = await copyTextToClipboard(bankBridgeUrl)
    if (ok) {
      setCopiedBridge(true)
      setTimeout(() => setCopiedBridge(false), 2000)
    } else {
      window.prompt('Link de pago (Puente Bancario):', bankBridgeUrl)
    }
  }

  const handleCopyWhatsApp = async () => {
    const text = buildWhatsAppQuoteText(effectiveOrder, client, business)
    const ok = await copyTextToClipboard(text)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } else {
      window.prompt('Copia el resumen de cotización:', text)
    }
  }

  const handleSendPdfWhatsApp = async () => {
    setBusyAction('whatsapp')
    setWaHint('')
    try {
      const res = await shareQuotePdfViaWhatsApp({
        order: effectiveOrder,
        client,
        business,
        includeBankDetails: includeBankInPdf,
      })
      if (res.mode === 'desktop-wa-download' || res.mode === 'desktop-wa-generic') {
        setWaHint(
          `PDF descargado (${res.filename}) y WhatsApp abierto con el mensaje listo — solo arrastra el PDF al chat y presiona Enviar.`,
        )
      } else if (res.mode === 'native-share') {
        setWaHint('PDF compartido con éxito.')
      }
    } catch (err) {
      console.error('Error al generar PDF para WhatsApp:', err)
      window.alert('No se pudo generar el PDF automático. Puedes usar Imprimir / Guardar PDF.')
    } finally {
      setBusyAction('')
    }
  }

  const handleDownloadDirectPdf = async () => {
    setBusyAction('pdf')
    try {
      const pdfFile = await generateQuotePdfFile({
        order: effectiveOrder,
        client,
        business,
        includeBankDetails: includeBankInPdf,
      })
      triggerFileDownload(pdfFile)
    } catch (err) {
      console.error('Error al descargar PDF:', err)
      handlePrintPdf()
    } finally {
      setBusyAction('')
    }
  }

  const handlePrintPdf = () => {
    const prevTitle = document.title
    const safeBrand = (business?.name || 'Ingeniebros-3D').replace(/[^a-zA-Z0-9-_]+/g, '-')
    const safeClient = (client?.name || 'Cliente').replace(/[^a-zA-Z0-9-_]+/g, '-')
    document.title = `Cotizacion-${safeBrand}-${order.folio}-${safeClient}`
    window.print()
    window.setTimeout(() => {
      document.title = prevTitle
    }, 600)
  }

  return (
    <div className="print-modal-root fixed inset-0 z-50 overflow-y-auto bg-slate-950/88 p-3 sm:p-6 backdrop-blur-md">
      {/* Barra superior de acciones y opciones de PDF (no se imprime) */}
      <div className="no-print studio-card animate-fade-up mx-auto mb-4 max-w-[860px] rounded-2xl px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Badge variant="mono">{order.folio}</Badge>
              <p className="text-sm font-bold text-white">Vista previa PDF de Cotización</p>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Al presionar “Imprimir / Guardar PDF” elige <strong className="text-slate-200">Guardar como PDF</strong> (se nombra automáticamente con el folio y cliente).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="successSolid"
              size="sm"
              onClick={handleSendPdfWhatsApp}
              disabled={Boolean(busyAction)}
            >
              {busyAction === 'whatsapp' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <MessageCircle className="h-4 w-4" />
              )}
              {busyAction === 'whatsapp' ? 'Preparando PDF...' : 'Enviar PDF por WhatsApp'}
            </Button>

            <Button
              size="sm"
              onClick={handleDownloadDirectPdf}
              disabled={Boolean(busyAction)}
            >
              {busyAction === 'pdf' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              Descargar PDF
            </Button>

            <Button variant="secondary" size="sm" onClick={handleCopyWhatsApp}>
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-400" />
                  Copiado
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  Mensaje
                </>
              )}
            </Button>

            <Button
              variant="secondary"
              size="sm"
              onClick={handlePrintPdf}
              title="Imprimir con el navegador"
            >
              <Printer className="h-4 w-4" />
              Imprimir
            </Button>

            <Button variant="outline" size="icon-sm" onClick={onClose} aria-label="Cerrar">
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {waHint && (
          <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/12 px-3.5 py-2 text-xs font-semibold text-emerald-200">
            <span>{waHint}</span>
            <button
              type="button"
              onClick={() => setWaHint('')}
              className="text-emerald-300 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Control rápido de Adelanto / Anticipo personalizado ($) para esta cotización */}
        {!hasRecordedDeposit && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5 border-t border-white/[0.07] pt-2.5 text-xs text-slate-300">
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="quote-custom-advance" className="font-semibold text-amber-300">
                Adelanto a solicitar ($ MXN):
              </label>
              <input
                id="quote-custom-advance"
                type="number"
                min={0}
                max={order.totals.total}
                step="1"
                value={customAdvanceInput}
                onChange={(e) => setCustomAdvanceInput(e.target.value)}
                placeholder={`${defaultHalfDeposit} (50%)`}
                className="w-32 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 font-mono text-xs font-bold text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setCustomAdvanceInput('')}
                className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] font-semibold text-slate-300 hover:border-amber-400/40 hover:text-white"
              >
                Usar 50% ({formatMXN(defaultHalfDeposit)})
              </button>
              {onUpdateRequestedDeposit && (
                <button
                  type="button"
                  onClick={handleSaveCustomAdvance}
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-500/20 border border-amber-400/40 px-2.5 py-1 text-[11px] font-bold text-amber-300 hover:bg-amber-500/30"
                >
                  {advanceSavedToast ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-400" />
                      Guardado
                    </>
                  ) : (
                    'Guardar en pedido'
                  )}
                </button>
              )}
            </div>
            <span className="text-[11px] text-slate-400">
              Actualiza el PDF, el QR y Mercado Pago al instante.
            </span>
          </div>
        )}

        {/* Toggle rápido del PDF con Switch shadcn/ui + Accesos Puente Bancario */}
        {hasBankInfo && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-2.5 text-xs text-slate-300">
            <div className="flex items-center gap-3">
              <Switch
                id="pdf-bank-switch"
                checked={includeBankInPdf}
                onCheckedChange={setIncludeBankInPdf}
              />
              <label htmlFor="pdf-bank-switch" className="cursor-pointer font-medium">
                Incluir Datos Bancarios SPEI y QR de Mercado Pago en el PDF
              </label>
            </div>
            {bankBridgeUrl && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyBridgeLink}
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-400/35 bg-amber-500/12 px-2.5 py-1 text-[11px] font-bold text-amber-300 transition hover:bg-amber-500/20"
                >
                  {copiedBridge ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-400" />
                      Link copiado
                    </>
                  ) : (
                    <>
                      <Link2 className="h-3 w-3" />
                      Copiar link Mercado Pago
                    </>
                  )}
                </button>
                <a
                  href={bankBridgeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-slate-200 transition hover:border-amber-400/40 hover:text-white"
                >
                  <QrCode className="h-3 w-3 text-[#00b1ea]" />
                  Probar pago Mercado Pago
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            )}
          </div>
        )}
      </div>

      {/* DOCUMENTO PDF EJECUTIVO — INGENIEBROS 3D */}
      <article className="print-sheet mx-auto max-w-[860px] overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl">
        {/* 1. CABECERA EJECUTIVA OBSIDIANA + ACENTO DORADO */}
        <header className="bg-slate-950 px-7 py-6 text-white border-b-[3px] border-amber-500">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <BrandLogo className="h-14 w-14 shrink-0 drop-shadow-md" />
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-amber-400">
                  {breakdownOrder
                    ? 'Cotización Formal · Impresión 3D · Desglose por Pieza y Ensamble'
                    : is3DOrder
                      ? 'Cotización Formal · Impresión 3D Personalizada'
                      : 'Cotización Formal · Grabado Láser'}
                </p>
                <h1 className="font-display mt-0.5 text-2xl font-extrabold tracking-tight text-white">
                  {business?.name || 'Ingeniebros 3D'}
                </h1>
                <p className="text-xs text-slate-300">
                  {business?.tagline || 'Impresión 3D y Grabado Láser Personalizado'}
                </p>
                {(business?.phone || business?.email || business?.address) && (
                  <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-slate-400">
                    {business?.phone && <span>WhatsApp: {business.phone}</span>}
                    {business?.email && <span>{business.email}</span>}
                    {business?.address && <span>{business.address}</span>}
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col items-start rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 sm:min-w-[220px] sm:items-end sm:text-right">
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                Folio de Pedido
              </span>
              <p className="mt-0.5 font-mono text-2xl font-extrabold tracking-tight text-amber-400">
                {order.folio}
              </p>
              <span className="mt-1.5 inline-flex items-center rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-100">
                Estatus: {statusMeta.label}
              </span>
            </div>
          </div>
        </header>

        {/* 2. BANDA DE METADATOS DEL DOCUMENTO (4 COLUMNAS ALINEADAS) */}
        <section className="grid grid-cols-2 gap-4 border-b border-slate-200 bg-slate-50 px-7 py-4 sm:grid-cols-4">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-slate-400">
              Preparado para
            </p>
            <p className="mt-0.5 text-xs font-extrabold text-slate-950">
              {client?.name || 'Cliente general'}
            </p>
            {client?.company && (
              <p className="truncate text-[11px] text-slate-600">{client.company}</p>
            )}
          </div>

          <div>
            <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-slate-400">
              Contacto
            </p>
            <p className="mt-0.5 text-xs font-semibold text-slate-800">{client?.phone || '—'}</p>
            {client?.email && (
              <p className="truncate text-[11px] text-slate-500">{client.email}</p>
            )}
          </div>

          <div>
            <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-slate-400">
              Emisión / Vigencia
            </p>
            <p className="mt-0.5 text-xs font-semibold text-slate-800">
              {formatDateLong(createdDate)}
            </p>
            <p className="text-[11px] text-slate-500">Válida al {formatDateLong(validUntil)}</p>
          </div>

          <div className="sm:text-right">
            <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-slate-400">
              Entrega estimada
            </p>
            <p className="mt-0.5 text-xs font-extrabold text-slate-950">
              {order.deliveryDate || 'Por confirmar'}
            </p>
            <p className="text-[11px] text-slate-500">
              Volumen: {formatUnitsLabel(order.totals.totalUnits)}
            </p>
          </div>
        </section>

        {/* CUERPO PRINCIPAL DEL DOCUMENTO */}
        <div className="space-y-6 px-7 py-6">
          {breakdownOrder ? (
            <>
              {/* Proyecto / Pieza Final */}
              {(projectMeta.projectName || projectMeta.projectSubtitle) && (
                <section className="print-avoid-break flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-950 text-amber-400">
                      <Puzzle className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-slate-400">
                        Proyecto / Pieza Final
                      </p>
                      <h2 className="font-display text-base font-extrabold text-slate-950">
                        {projectMeta.projectName || 'Cotización Desglosada'}
                      </h2>
                      {projectMeta.projectSubtitle && (
                        <p className="text-xs text-slate-600">{projectMeta.projectSubtitle}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold uppercase">
                    <span className="rounded-full bg-slate-900 px-2.5 py-1 text-amber-300">
                      {breakdownPieces.length}{' '}
                      {breakdownPieces.length === 1 ? 'pieza' : 'piezas'}
                    </span>
                    {breakdownAccessories.length > 0 && (
                      <span className="rounded-full border border-slate-300 bg-white px-2.5 py-1 text-slate-700">
                        {breakdownAccessories.length}{' '}
                        {breakdownAccessories.length === 1 ? 'accesorio' : 'accesorios'}
                      </span>
                    )}
                  </div>
                </section>
              )}

              {/* A. DESGLOSE POR PIEZA */}
              {breakdownPieces.length > 0 && (
                <section>
                  <div className="mb-3 flex items-center justify-between rounded-lg bg-slate-100 px-3.5 py-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-slate-600">
                    <span>Desglose por Pieza, Color y Especificaciones</span>
                    <span>Costo e Importe (MXN)</span>
                  </div>

                  <div className="space-y-3">
                    {breakdownPieces.map((piece, idx) => {
                      const calc = calculateItemTotals(piece)
                      return (
                        <div
                          key={piece.id}
                          className="print-avoid-break overflow-hidden rounded-xl border border-slate-200 bg-white"
                        >
                          <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                            <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-xl border border-slate-200/90 bg-slate-50 p-1.5">
                              {piece.tumblerImage ? (
                                <img
                                  src={piece.tumblerImage}
                                  alt={piece.tumblerName}
                                  className="h-full w-full object-contain"
                                />
                              ) : (
                                <Box className="h-8 w-8 text-slate-300" />
                              )}
                            </div>

                            <div className="min-w-0 flex-1 space-y-2">
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 font-mono text-[10px] font-bold text-white">
                                      {idx + 1}
                                    </span>
                                    <h3 className="text-sm font-extrabold text-slate-950">
                                      {piece.tumblerName}
                                    </h3>
                                  </div>
                                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                                    {piece.tumblerColor && (
                                      <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-semibold text-slate-800">
                                        <span
                                          className="h-2.5 w-2.5 rounded-full border border-slate-400/70"
                                          style={{
                                            backgroundColor: piece.tumblerColorHex || '#18181b',
                                          }}
                                        />
                                        {piece.tumblerColor}
                                      </span>
                                    )}
                                    {piece.material && (
                                      <span className="rounded-full bg-slate-900 px-2.5 py-0.5 font-bold text-white">
                                        {piece.material}
                                      </span>
                                    )}
                                    {piece.dimensions && (
                                      <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 font-medium text-slate-700">
                                        Medida: {piece.dimensions}
                                      </span>
                                    )}
                                    {piece.finish && (
                                      <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 font-medium text-slate-700">
                                        {piece.finish}
                                      </span>
                                    )}
                                    {piece.weightGrams && (
                                      <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-slate-500">
                                        {piece.weightGrams}
                                      </span>
                                    )}
                                  </div>
                                </div>

                                <div className="text-right tabular-nums">
                                  <p className="font-display text-lg font-extrabold text-slate-950">
                                    {formatMXN(calc.lineSubtotal)}
                                  </p>
                                  <p className="text-[11px] text-slate-500">
                                    {formatUnitsLabel(calc.quantity)} ×{' '}
                                    <strong className="text-slate-700">
                                      {formatMXN(calc.unitTumblerPrice)}
                                    </strong>
                                  </p>
                                </div>
                              </div>

                              {piece.specsNotes && (
                                <p className="rounded-lg border border-slate-200/80 bg-slate-50 px-3 py-1.5 text-[11px] text-slate-600">
                                  <span className="font-bold text-slate-700">Especificaciones:</span>{' '}
                                  {piece.specsNotes}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </section>
              )}

              {/* B. ACCESORIOS Y COMPONENTES PARA COMPLETAR LA PIEZA FINAL */}
              {breakdownAccessories.length > 0 && (
                <section className="print-avoid-break">
                  <div className="mb-3 flex items-center justify-between rounded-lg bg-slate-900 px-3.5 py-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-white">
                    <span className="inline-flex items-center gap-1.5">
                      <Wrench className="h-3.5 w-3.5 text-amber-400" />
                      Accesorios y Componentes Requeridos para Completar la Pieza Final
                    </span>
                    <span className="text-amber-300">Importe (MXN)</span>
                  </div>

                  <div className="overflow-hidden rounded-xl border border-slate-200 bg-white divide-y divide-slate-200">
                    {breakdownAccessories.map((acc, idx) => {
                      const calc = calculateItemTotals(acc)
                      return (
                        <div
                          key={acc.id}
                          className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 p-1">
                              {acc.tumblerImage ? (
                                <img
                                  src={acc.tumblerImage}
                                  alt={acc.tumblerName}
                                  className="h-full w-full object-contain"
                                />
                              ) : (
                                <Package className="h-5 w-5 text-slate-400" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700">
                                  A{idx + 1}
                                </span>
                                <p className="text-xs font-extrabold text-slate-950">
                                  {acc.tumblerName}
                                </p>
                                {acc.category && (
                                  <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                                    {acc.category}
                                  </span>
                                )}
                              </div>
                              {(acc.tumblerColor || acc.specsNotes) && (
                                <p className="mt-0.5 text-[11px] text-slate-500">
                                  {[acc.tumblerColor, acc.specsNotes].filter(Boolean).join(' · ')}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="text-right tabular-nums">
                            <p className="text-sm font-extrabold text-slate-950">
                              {formatMXN(calc.lineSubtotal)}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {calc.quantity} {acc.unitLabel || 'pza'} ×{' '}
                              {formatMXN(calc.unitTumblerPrice)}
                            </p>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </section>
              )}

              {/* C. CÓMO SE VERÍA ARMADA (PIEZA FINAL ENSAMBLADA) */}
              {(projectMeta.assembledImage || projectMeta.assembledNotes) && (
                <section className="print-avoid-break overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <div className="flex items-center justify-between bg-slate-950 px-4 py-2.5 text-[10px] font-bold uppercase tracking-[0.16em] text-white">
                    <span className="inline-flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                      Vista de Referencia · Cómo Se Vería la Pieza Armada
                    </span>
                    <span className="text-amber-300">Ensamble Final</span>
                  </div>
                  <div className="p-4 space-y-3 bg-slate-50/70">
                    {projectMeta.assembledImage && (
                      <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white p-3">
                        <img
                          src={projectMeta.assembledImage}
                          alt="Vista de cómo se vería la pieza armada"
                          className="max-h-80 w-auto rounded-lg object-contain"
                        />
                      </div>
                    )}
                    {projectMeta.assembledNotes && (
                      <p className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-700">
                        <span className="font-bold text-slate-900">Detalle del armado:</span>{' '}
                        {projectMeta.assembledNotes}
                      </p>
                    )}
                  </div>
                </section>
              )}
            </>
          ) : (
            /* 3. TABLA / PARTIDAS DE TERMOS Y ESPECIFICACIONES */
            <section>
            <div className="mb-3 flex items-center justify-between rounded-lg bg-slate-100 px-3.5 py-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-slate-600">
              <span>Concepto y Especificaciones de Grabado</span>
              <span>Desglose e Importe (MXN)</span>
            </div>

            <div className="space-y-4">
              {order.items.map((item, idx) => {
                const calc = calculateItemTotals(item)
                const fontMeta = getEngravingFontMeta(item.engravingFont)
                const meta = getItemBreakdownLabels(item)
                const cleanDesignTitle = formatCleanDesignName(item.engravingDesignName)

                return (
                  <div
                    key={item.id}
                    className="print-avoid-break overflow-hidden rounded-xl border border-slate-200 bg-white"
                  >
                    {/* Fila principal del producto */}
                    <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                      <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-[#f3f0ec] p-1.5">
                        {item.itemKind === 'impresion-3d' ? (
                          <img
                            src={item.tumblerImage}
                            alt={item.tumblerName}
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <ColoredTumblerImage
                            tumblerId={item.tumblerId}
                            src={item.tumblerImage}
                            colorHex={item.tumblerColorHex}
                            alt={item.tumblerName}
                            className="h-full w-full object-contain"
                          />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 font-mono text-[10px] font-bold text-white">
                                {idx + 1}
                              </span>
                              <h3 className="text-sm font-extrabold text-slate-950">
                                {item.tumblerName}
                              </h3>
                            </div>
                            <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                              <span>Color:</span>
                              {item.itemKind !== 'impresion-3d' && (
                                <span
                                  className="inline-block h-3 w-3 rounded-full border border-slate-400/70"
                                  style={{ backgroundColor: item.tumblerColorHex || '#181a1f' }}
                                />
                              )}
                              <span className="font-semibold text-slate-800">{item.tumblerColor}</span>
                              <span>· Cantidad:</span>
                              <span className="font-bold text-slate-900">
                                {formatUnitsLabel(calc.quantity)}
                              </span>
                            </p>
                          </div>

                          <div className="text-right tabular-nums">
                            <p className="font-display text-lg font-extrabold text-slate-950">
                              {formatMXN(calc.lineSubtotal)}
                            </p>
                            <div className="mt-0.5 flex flex-wrap justify-end gap-x-2 text-[11px] text-slate-500">
                              <span>
                                {meta.baseLabel}:{' '}
                                <strong className="text-slate-700">
                                  {formatMXN(calc.unitTumblerPrice)}
                                </strong>
                              </span>
                              {item.hasLaserEngraving && calc.unitEngravingPrice > 0 && (
                                <span>
                                  + {meta.extraLabel}:{' '}
                                  <strong className="text-slate-700">
                                    {formatMXN(calc.unitEngravingPrice)}
                                  </strong>
                                </span>
                              )}
                              {calc.quantity > 1 && <span>(c/u)</span>}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Panel de Especificaciones de Grabado Láser */}
                    {item.hasLaserEngraving ? (
                      <div className="border-t border-slate-200 bg-slate-50/80 px-4 py-3.5 text-xs">
                        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 font-extrabold text-slate-900">
                            <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                            {meta.specTitle}
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-600">
                              {getEngravingPositionLabel(item.engravingPosition)}
                            </span>
                            {meta.cleanDimensions && (
                              <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                                {meta.cleanDimensions}
                              </span>
                            )}
                          </div>
                        </div>

                        <div
                          className={`grid grid-cols-1 gap-3 ${
                            meta.hasDesign && meta.hasText ? 'sm:grid-cols-2' : ''
                          }`}
                        >
                          {meta.hasDesign && (
                            <div className="flex items-center gap-3 rounded-lg border border-slate-200/90 bg-white p-2.5">
                              {item.engravingDesignImage && (
                                <img
                                  src={item.engravingDesignImage}
                                  alt={cleanDesignTitle || 'Diseño'}
                                  className="h-12 w-12 shrink-0 rounded-md border border-slate-200 bg-slate-50 object-contain p-1"
                                />
                              )}
                              <div className="min-w-0">
                                <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-400">
                                  {meta.is360 ? 'Diseño 360°' : 'Diseño / Referencia'}
                                </p>
                                <p className="truncate text-sm font-extrabold text-slate-950">
                                  {cleanDesignTitle || 'Diseño personalizado'}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  Acabado acero inoxidable color plata
                                </p>
                              </div>
                            </div>
                          )}

                          {meta.hasText && (
                            <div className="flex flex-col justify-center rounded-lg border border-slate-200/90 bg-white px-3 py-2.5">
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-400">
                                  Texto personalizado
                                </p>
                                {calc.unitEngravingPrice > 0 && (
                                  <span className="rounded-full bg-slate-900 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                                    +{formatMXN(calc.unitEngravingPrice)}
                                  </span>
                                )}
                              </div>
                              <p
                                className={`mt-0.5 ${fontMeta.className} text-base font-bold text-slate-950`}
                              >
                                “{item.engravingText}”
                              </p>
                              <p className="text-[11px] text-slate-500">
                                Tipografía: {fontMeta.label}
                              </p>
                            </div>
                          )}
                        </div>

                        {item.engravingNotes && (
                          <p className="mt-2.5 rounded-lg border border-slate-200/70 bg-white px-3 py-1.5 text-[11px] text-slate-600">
                            <span className="font-bold text-slate-700">Indicaciones técnicas:</span>{' '}
                            {item.engravingNotes}
                          </p>
                        )}

                        {item.proposal360Image && (
                          <div className="print-avoid-break mt-3 overflow-hidden rounded-xl border border-slate-200 bg-white">
                            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-white">
                              <span>Propuesta Visual 360° (4 Vistas)</span>
                              <span className="text-amber-300">Acero Inoxidable Plata</span>
                            </div>
                            <div className="bg-[#ddd7cf] p-1">
                              <img
                                src={item.proposal360Image}
                                alt="Propuesta 360° 4 vistas"
                                className="block h-auto w-full rounded-md"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                      ) : item.itemKind === 'impresion-3d' ? (
                        <div className="border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700 space-y-1">
                          <p className="font-bold text-slate-900">{meta.specTitle}</p>
                          {item.engravingDesignName && (
                            <p className="text-slate-600">{item.engravingDesignName}</p>
                          )}
                          {item.engravingText && (
                            <p className="text-slate-700">
                              <span className="font-semibold text-slate-500">Texto / Enlace:</span>{' '}
                              {item.engravingText}
                            </p>
                          )}
                          {item.engravingNotes && (
                            <p className="text-slate-600">
                              <span className="font-semibold text-slate-500">Detalles:</span>{' '}
                              {item.engravingNotes}
                            </p>
                          )}
                        </div>
                      ) : (
                        <div className="border-t border-slate-200 bg-slate-50 px-4 py-2 text-xs text-slate-500">
                          Sin grabado láser — termo liso sin personalización.
                        </div>
                      )}
                  </div>
                )
              })}
            </div>
          </section>
          )}

          {/* 4. BLOQUE FINANCIERO + DATOS BANCARIOS SPEI (NO SE PARTE EN DOS PÁGINAS) */}
          <section className="print-avoid-break grid grid-cols-1 items-start gap-5 border-t border-slate-200 pt-5 md:grid-cols-12">
            {/* Izquierda: Datos Bancarios SPEI + Condiciones */}
            <div className="space-y-3.5 md:col-span-7">
              {showBankDetails && (
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <div className="flex items-center justify-between gap-2 bg-slate-950 px-4 py-2.5 text-white">
                    <div className="flex items-center gap-2">
                      <Landmark className="h-4 w-4 shrink-0 text-amber-400" />
                      <span className="text-[10px] font-bold uppercase tracking-[0.16em]">
                        Formas de Pago
                      </span>
                    </div>
                    <span className="text-[10px] font-semibold text-slate-300">
                      {bankBridgeUrl ? 'SPEI (Sin comisión) · Mercado Pago (Con comisión)' : 'Transferencia SPEI'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 divide-y divide-slate-200 sm:grid-cols-12 sm:divide-x sm:divide-y-0">
                    {/* Opción 1: Transferencia SPEI (Sin comisión) */}
                    <div className={`space-y-3 p-4 text-xs ${bankBridgeUrl ? 'sm:col-span-7' : 'sm:col-span-12'}`}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <SpeiLogo className="h-6 w-auto" />
                          <span className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-slate-600">
                            Opción 1
                          </span>
                        </div>
                        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[9px] font-extrabold uppercase text-emerald-700">
                          Sin comisión
                        </span>
                      </div>

                      {business?.bankHolder && (
                        <div>
                          <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-400">
                            Titular de la cuenta
                          </p>
                          <p className="mt-0.5 text-[13px] font-extrabold text-slate-950">
                            {business.bankHolder}
                          </p>
                        </div>
                      )}

                      {business?.bankClabe && (
                        <div>
                          <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-400">
                            CLABE Interbancaria (18 dígitos)
                          </p>
                          <div className="mt-1 flex items-center gap-1.5">
                            <p className="min-w-0 flex-1 select-all rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-[13px] font-extrabold tracking-wide text-slate-950">
                              {String(business.bankClabe).replace(/\s+/g, '')}
                            </p>
                            <button
                              type="button"
                              onClick={handleCopyClabe}
                              className="no-print inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-800 transition hover:bg-slate-100"
                            >
                              {copiedClabe ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                                  Copiada
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3.5 w-3.5" />
                                  Copiar
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-2 pt-0.5">
                        {business?.bankName && (
                          <div>
                            <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-400">
                              Banco
                            </p>
                            <div className="mt-0.5">
                              <ScotiabankLogo bankName={business.bankName} className="h-5 w-5" />
                            </div>
                          </div>
                        )}
                        <div>
                          <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-400">
                            Concepto / Folio
                          </p>
                          <p className="mt-1 font-mono text-xs font-extrabold text-slate-900">
                            {order.folio}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Opción 2: Mercado Pago (QR + Link · Con comisión) */}
                    {bankBridgeUrl && (
                      <div className="flex flex-col items-center justify-between gap-2 bg-slate-50/75 p-4 text-center sm:col-span-5">
                        <div className="flex flex-col items-center gap-1">
                          <MercadoPagoLogo className="h-6" />
                          <span className="inline-block rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[9px] font-extrabold uppercase text-amber-800">
                            Con comisión MP (+4% aprox.)
                          </span>
                        </div>

                        {qrDataUrl && (
                          <a
                            href={bankBridgeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block rounded-xl border border-slate-200 bg-white p-1.5 shadow-xs transition hover:border-[#009ee3]"
                            title="Escanea o haz clic para pagar con Mercado Pago"
                          >
                            <img
                              src={qrDataUrl}
                              alt="Código QR Mercado Pago"
                              className="h-24 w-24"
                            />
                          </a>
                        )}

                        <div className="w-full space-y-1.5">
                          <MercadoPagoMethodsRow size="sm" />
                          <p className="text-[10px] leading-tight text-slate-600">
                            <strong className="text-slate-900">Escanea el QR</strong> para pagar en
                            1 exhibición.
                          </p>
                          <a
                            href={bankBridgeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="no-print inline-flex w-full items-center justify-center gap-1 rounded-lg bg-[#009ee3] px-2.5 py-1.5 text-[11px] font-extrabold text-white transition hover:bg-[#00b1ea]"
                          >
                            <CreditCard className="h-3.5 w-3.5" />
                            Pagar con Mercado Pago
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {(order.generalNotes || termsNote) && (
                <div className="space-y-2.5 rounded-xl border border-slate-200/90 bg-slate-50/80 p-3.5 text-[11px] text-slate-600">
                  {order.generalNotes && (
                    <div>
                      <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-500">
                        Observaciones del pedido
                      </p>
                      <p className="mt-0.5 text-slate-800">{order.generalNotes}</p>
                    </div>
                  )}
                  {termsNote && (
                    <div>
                      <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-500">
                        Términos y condiciones
                      </p>
                      <ul className="mt-1 list-disc space-y-0.5 pl-4 leading-relaxed text-slate-600">
                        <li>{termsNote}</li>
                        <li>
                          Comparte tu comprobante de transferencia indicando el folio{' '}
                          <strong className="font-mono text-slate-800">{order.folio}</strong>.
                        </li>
                        <li>
                          Vigencia de esta cotización: <strong>{validityDays} días naturales</strong>.
                        </li>
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Derecha: Resumen Financiero */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white md:col-span-5">
              <div className="space-y-2.5 p-4 text-xs tabular-nums">
                <p className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-slate-400">
                  {breakdownOrder ? 'Desglose Financiero y Precio Neto' : 'Resumen de Importes'}
                </p>

                {breakdownOrder ? (
                  <>
                    <div className="flex items-center justify-between text-slate-600">
                      <span>
                        Piezas desglosadas ({formatUnitsLabel(order.totals.piecesUnits || 0)})
                      </span>
                      <span className="font-bold text-slate-900">
                        {formatMXN(order.totals.piecesSubtotal || 0)}
                      </span>
                    </div>

                    {(order.totals.accessoriesSubtotal > 0 || breakdownAccessories.length > 0) && (
                      <div className="flex items-center justify-between text-slate-600">
                        <span>
                          Accesorios / Componentes (
                          {formatUnitsLabel(order.totals.accessoriesUnits || 0)})
                        </span>
                        <span className="font-bold text-slate-900">
                          {formatMXN(order.totals.accessoriesSubtotal || 0)}
                        </span>
                      </div>
                    )}

                    {(order.totals.assemblyCost || 0) > 0 && (
                      <div className="flex items-center justify-between text-slate-600">
                        <span className="truncate pr-2">
                          {projectMeta.assemblyLabel || 'Armado / Ensamble'}
                        </span>
                        <span className="font-bold text-slate-900">
                          {formatMXN(order.totals.assemblyCost)}
                        </span>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <div className="flex items-center justify-between text-slate-600">
                      <span>
                        {summaryLabels.baseRowLabel} ({formatUnitsLabel(order.totals.totalUnits)})
                      </span>
                      <span className="font-bold text-slate-900">
                        {formatMXN(order.totals.tumblersSubtotal)}
                      </span>
                    </div>

                    {order.totals.engravingSubtotal > 0 && (
                      <div className="flex items-center justify-between text-slate-600">
                        <span>
                          {summaryLabels.extraRowLabel} (
                          {formatUnitsLabel(order.totals.engravedUnits)})
                        </span>
                        <span className="font-bold text-slate-900">
                          {formatMXN(order.totals.engravingSubtotal)}
                        </span>
                      </div>
                    )}
                  </>
                )}

                {order.totals.discountAmount > 0 && (
                  <div className="flex items-center justify-between font-semibold text-emerald-700">
                    <span>Descuento ({order.totals.combinedDiscountPercent}%)</span>
                    <span>-{formatMXN(order.totals.discountAmount)}</span>
                  </div>
                )}

                {order.includeIva && (
                  <div className="flex items-center justify-between text-slate-600">
                    <span>IVA (16%)</span>
                    <span className="font-bold text-slate-900">
                      {formatMXN(order.totals.ivaAmount)}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between bg-slate-950 px-4 py-3.5 text-white tabular-nums">
                <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-amber-400">
                  {breakdownOrder ? 'Precio Neto Total' : 'Total MXN'}
                </span>
                <span className="font-display text-2xl font-extrabold tracking-tight">
                  {formatMXN(order.totals.total)}
                </span>
              </div>

              <div className="space-y-1.5 bg-slate-50 px-4 py-3 text-xs tabular-nums">
                <div className="flex items-center justify-between text-slate-600">
                  <span>
                    {hasRecordedDeposit
                      ? 'Anticipo registrado'
                      : hasCustomAdvance
                        ? 'Adelanto / Anticipo solicitado'
                        : `Anticipo sugerido (${business?.defaultDepositPercent || 50}%)`}
                  </span>
                  <span className="font-bold text-slate-900">
                    {formatMXN(suggestedDeposit)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-slate-200 pt-1.5">
                  <span className="font-bold text-slate-700">
                    {hasCustomAdvance ? 'Resto al entregar' : 'Saldo al entregar'}
                  </span>
                  <span
                    className={`text-sm font-extrabold ${
                      isPaidOff ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {isPaidOff
                      ? 'Liquidado ($0.00)'
                      : formatMXN(hasCustomAdvance ? remainingAfterAdvance : order.totals.balanceDue)}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* 5. ATENCIÓN Y COTIZACIÓN REALIZADA POR */}
          <section className="print-avoid-break flex flex-col justify-between gap-3 rounded-xl border border-slate-200/90 bg-slate-50/70 px-5 py-3.5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-950 text-amber-400">
                <UserCheck className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
                  Atención y cotización realizada por
                </p>
                <p className="mt-0.5 text-sm font-extrabold text-slate-950">
                  {business?.preparedBy || 'Ing. Juan Pablo Barajas'}
                </p>
              </div>
            </div>

            <div className="text-left text-[11px] text-slate-500 sm:text-right">
              <p className="font-bold text-slate-700">{business?.name || 'Ingeniebros 3D'}</p>
              <p>
                Documento emitido electrónicamente · Folio{' '}
                <span className="font-mono font-semibold text-slate-700">{order.folio}</span>
              </p>
            </div>
          </section>
        </div>

        {/* 6. PIE DE PÁGINA FORMAL */}
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-7 py-3 text-[10px] text-slate-500">
          <span>
            <strong className="font-bold text-slate-700">
              {business?.name || 'Ingeniebros 3D'}
            </strong>{' '}
            · Personalización en Grabado Láser e Impresión 3D
          </span>
          <span>Gracias por tu preferencia · {order.folio}</span>
        </footer>
      </article>
    </div>
  )
}
