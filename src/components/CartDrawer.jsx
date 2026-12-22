import { useEffect, useMemo, useState } from 'react'
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  Landmark,
  Loader2,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { copyTextToClipboard } from '../lib/clipboard'
import ColoredTumblerImage from './ColoredTumblerImage'
import {
  generateQuotePdfFile,
  shareQuotePdfViaWhatsApp,
  triggerFileDownload,
} from '../lib/generateQuotePdf'
import {
  calculateItemTotals,
  calculateQuoteTotals,
  formatCleanDesignName,
  formatMXN,
  getItemBreakdownLabels,
  getSummaryRowLabels,
} from '../lib/pricing'

export default function CartDrawer({
  open,
  cartItems,
  volumeTiers,
  business,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onSubmitOrder,
}) {
  const [customer, setCustomer] = useState({
    name: '',
    phone: '',
    email: '',
    company: '',
    deliveryDate: '',
    notes: '',
  })
  const [includeIva, setIncludeIva] = useState(false)
  const [error, setError] = useState('')
  const [confirmed, setConfirmed] = useState(null) // { order, client }
  const [busyAction, setBusyAction] = useState('')
  const [copiedClabe, setCopiedClabe] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  const totals = useMemo(
    () =>
      calculateQuoteTotals({
        items: cartItems,
        applyVolumeDiscount: true,
        volumeTiers,
        extraDiscountPercent: 0,
        includeIva,
        depositAmount: 0,
      }),
    [cartItems, volumeTiers, includeIva],
  )

  const summaryLabels = useMemo(() => getSummaryRowLabels(cartItems), [cartItems])

  if (!open) return null

  const depositPct = Number(business?.defaultDepositPercent) || 50
  const suggestedDeposit = Math.round((totals.total * depositPct) / 100)

  const handleCheckout = async (event) => {
    event.preventDefault()
    setError('')
    if (cartItems.length === 0) {
      setError('Tu carrito está vacío.')
      return
    }
    if (!customer.name.trim()) {
      setError('Por favor ingresa tu nombre completo.')
      return
    }
    if (!customer.phone.trim()) {
      setError('Por favor ingresa tu número de WhatsApp para dar seguimiento.')
      return
    }

    const result = onSubmitOrder({
      customer: {
        name: customer.name.trim(),
        phone: customer.phone.trim(),
        email: customer.email.trim(),
        company: customer.company.trim(),
      },
      deliveryDate: customer.deliveryDate,
      generalNotes: customer.notes.trim(),
      includeIva,
      items: cartItems,
    })

    if (result?.order) {
      setConfirmed(result)
    }
  }

  const handleSendWhatsApp = async () => {
    if (!confirmed) return
    setBusyAction('whatsapp')
    try {
      await shareQuotePdfViaWhatsApp({
        order: confirmed.order,
        client: confirmed.client,
        business,
        includeBankDetails: business?.showBankDetailsInQuote !== false,
      })
    } finally {
      setBusyAction('')
    }
  }

  const handleDownloadPdf = async () => {
    if (!confirmed) return
    setBusyAction('pdf')
    try {
      const pdfFile = await generateQuotePdfFile({
        order: confirmed.order,
        client: confirmed.client,
        business,
        includeBankDetails: business?.showBankDetailsInQuote !== false,
      })
      triggerFileDownload(pdfFile)
    } finally {
      setBusyAction('')
    }
  }

  const handleCopyClabe = async () => {
    const clean = String(business?.bankClabe || '').replace(/\s+/g, '')
    if (!clean) return
    const ok = await copyTextToClipboard(clean)
    if (ok) {
      setCopiedClabe(true)
      window.setTimeout(() => setCopiedClabe(false), 2200)
    }
  }

  const handleCloseDrawer = () => {
    setConfirmed(null)
    setError('')
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/80 backdrop-blur-sm"
      onClick={handleCloseDrawer}
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        className="studio-card animate-fade-up flex h-full w-full max-w-xl flex-col rounded-none border-y-0 border-r-0 border-l border-white/[0.1] sm:rounded-l-3xl"
      >
        {/* Cabecera */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-extrabold text-white">
                {confirmed ? '¡Pedido Registrado!' : 'Tu Carrito de Pedido'}
              </h2>
              <p className="text-xs text-slate-400">
                {confirmed
                  ? `Folio ${confirmed.order.folio} guardado en Ingeniebros 3D`
                  : `${totals.totalUnits} ${totals.totalUnits === 1 ? 'termo' : 'termos'} en tu carrito`}
              </p>
            </div>
          </div>
          <Button variant="outline" size="icon-sm" onClick={handleCloseDrawer} aria-label="Cerrar">
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Contenido scrollable */}
        <div className="flex-1 overflow-y-auto p-6">
          {confirmed ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-center">
                <CheckCircle2 className="mx-auto mb-2 h-10 w-10 text-emerald-400" />
                <Badge variant="mono" className="mb-1.5">
                  {confirmed.order.folio}
                </Badge>
                <h3 className="font-display text-lg font-extrabold text-white">
                  ¡Gracias, {confirmed.client.name}!
                </h3>
                <p className="mt-1 text-xs text-slate-300">
                  Tu pedido ya quedó guardado automáticamente en la carpeta de clientes de{' '}
                  <strong>{business?.name || 'Ingeniebros 3D'}</strong>. Envíalo ahora por WhatsApp
                  con tu cotización PDF para confirmar tu diseño.
                </p>
              </div>

              <div className="space-y-2.5">
                <Button
                  variant="successSolid"
                  size="lg"
                  className="w-full"
                  onClick={handleSendWhatsApp}
                  disabled={Boolean(busyAction)}
                >
                  {busyAction === 'whatsapp' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <MessageCircle className="h-4 w-4" />
                  )}
                  Enviar Pedido y PDF por WhatsApp
                </Button>

                <Button
                  size="lg"
                  className="w-full"
                  onClick={handleDownloadPdf}
                  disabled={Boolean(busyAction)}
                >
                  {busyAction === 'pdf' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4" />
                  )}
                  Descargar Cotización PDF
                </Button>
              </div>

              {/* Datos bancarios rápidos SPEI */}
              {business?.bankClabe && (
                <div className="studio-well space-y-2.5 rounded-2xl p-4 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-amber-300">
                      <Landmark className="h-4 w-4" />
                      Pago SPEI ({business.bankName || 'Scotiabank'})
                    </span>
                    <Button variant="amberSoft" size="xs" onClick={handleCopyClabe}>
                      {copiedClabe ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-400" />
                          Copiada
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Copiar CLABE
                        </>
                      )}
                    </Button>
                  </div>
                  <p className="text-slate-400">
                    Titular: <strong className="text-white">{business.bankHolder}</strong>
                  </p>
                  <p className="select-all rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-center font-mono text-sm font-extrabold tracking-wider text-amber-300">
                    {String(business.bankClabe).replace(/\s+/g, '')}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Total: <strong className="text-white">{formatMXN(confirmed.order.totals.total)}</strong> ·
                    Anticipo {depositPct}%:{' '}
                    <strong className="text-emerald-400">
                      {formatMXN(Math.round((confirmed.order.totals.total * depositPct) / 100))}
                    </strong>
                  </p>
                </div>
              )}

              <Button variant="outline" className="w-full" onClick={handleCloseDrawer}>
                Seguir explorando la tienda
              </Button>
            </div>
          ) : cartItems.length === 0 ? (
            <div className="flex h-full min-h-[320px] flex-col items-center justify-center text-center">
              <ShoppingBag className="mb-3 h-12 w-12 text-slate-600" />
              <h3 className="font-display text-base font-bold text-slate-200">
                Tu carrito está vacío
              </h3>
              <p className="mt-1 max-w-xs text-xs text-slate-400">
                Elige tu termo Owala 32oz o MEWAY 20oz, personaliza tu grabado láser 360° y agrégalo
                aquí para cotizar al instante.
              </p>
              <Button className="mt-4" size="sm" onClick={handleCloseDrawer}>
                Explorar termos
              </Button>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Lista de items */}
              <div className="space-y-3">
                {cartItems.map((item) => {
                  const calc = calculateItemTotals(item)
                  const meta = getItemBreakdownLabels(item)
                  const cleanDesign = formatCleanDesignName(item.engravingDesignName)
                  return (
                    <div key={item.id} className="studio-well rounded-2xl p-3">
                      <div className="flex gap-3">
                        <div className="product-stage flex h-16 w-16 shrink-0 items-center justify-center rounded-xl p-1">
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
                          <div className="flex items-start justify-between gap-2">
                            <p className="truncate text-sm font-bold text-white">
                              {item.tumblerName}
                            </p>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(item.id)}
                              className="text-slate-500 hover:text-rose-400"
                              title="Quitar"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          {item.itemKind !== 'impresion-3d' && item.tumblerColor && (
                            <p className="mt-0.5 inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-300">
                              <span
                                className="inline-block h-2.5 w-2.5 rounded-full border border-white/30"
                                style={{ backgroundColor: item.tumblerColorHex || '#181a1f' }}
                              />
                              <span>Color: {item.tumblerColor}</span>
                            </p>
                          )}

                          {item.itemKind === 'impresion-3d' ? (
                            <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-sky-300">
                              <Sparkles className="h-3 w-3" />
                              {meta.specTitle}
                            </p>
                          ) : item.hasLaserEngraving ? (
                            <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300">
                              <Sparkles className="h-3 w-3" />
                              {meta.specTitle}
                            </p>
                          ) : (
                            <p className="mt-0.5 text-[11px] text-slate-400">Termo liso</p>
                          )}

                          {(cleanDesign || item.engravingText) && (
                            <p className="mt-0.5 truncate text-[11px] text-slate-300">
                              {[cleanDesign, item.engravingText ? `“${item.engravingText}”` : '']
                                .filter(Boolean)
                                .join(' · ')}
                            </p>
                          )}

                          <div className="mt-2 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1">
                              <Button
                                variant="secondary"
                                size="icon-sm"
                                className="h-7 w-7"
                                onClick={() => onUpdateQty(item.id, Math.max(1, item.quantity - 1))}
                              >
                                <Minus className="h-3 w-3" />
                              </Button>
                              <span className="w-7 text-center font-mono text-xs font-bold text-white">
                                {item.quantity}
                              </span>
                              <Button
                                variant="secondary"
                                size="icon-sm"
                                className="h-7 w-7"
                                onClick={() => onUpdateQty(item.id, item.quantity + 1)}
                              >
                                <Plus className="h-3 w-3" />
                              </Button>
                            </div>
                            <span className="font-mono text-sm font-extrabold text-emerald-400">
                              {formatMXN(calc.lineSubtotal)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Resumen financiero */}
              <div className="studio-well space-y-2 rounded-2xl p-4 text-xs tabular-nums">
                <div className="flex justify-between text-slate-300">
                  <span>
                    {summaryLabels.baseRowLabel} ({totals.totalUnits} pza
                    {totals.totalUnits > 1 ? 's' : ''})
                  </span>
                  <span className="font-bold text-white">{formatMXN(totals.tumblersSubtotal)}</span>
                </div>
                {totals.engravingSubtotal > 0 && (
                  <div className="flex justify-between text-slate-300">
                    <span>{summaryLabels.extraRowLabel}</span>
                    <span className="font-bold text-white">
                      {formatMXN(totals.engravingSubtotal)}
                    </span>
                  </div>
                )}
                {totals.discountAmount > 0 && (
                  <div className="flex justify-between font-bold text-emerald-400">
                    <span>Descuento mayoreo ({totals.combinedDiscountPercent}%)</span>
                    <span>-{formatMXN(totals.discountAmount)}</span>
                  </div>
                )}
                <div className="flex items-center justify-between border-t border-white/[0.08] pt-2">
                  <label htmlFor="cart-iva-switch" className="cursor-pointer text-slate-300">
                    Requiero factura (+IVA 16%)
                  </label>
                  <Switch
                    id="cart-iva-switch"
                    checked={includeIva}
                    onCheckedChange={setIncludeIva}
                  />
                </div>
                {includeIva && (
                  <div className="flex justify-between text-slate-300">
                    <span>IVA (16%)</span>
                    <span>{formatMXN(totals.ivaAmount)}</span>
                  </div>
                )}
                <div className="flex items-center justify-between border-t border-white/[0.08] pt-2.5">
                  <span className="text-sm font-extrabold text-white">Total MXN</span>
                  <span className="font-display text-xl font-extrabold text-amber-300">
                    {formatMXN(totals.total)}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Anticipo {depositPct}% para iniciar grabado:{' '}
                  <strong className="text-slate-200">{formatMXN(suggestedDeposit)}</strong>
                </p>
              </div>

              {/* Formulario de datos del cliente */}
              <form id="cart-checkout-form" onSubmit={handleCheckout} className="space-y-3">
                <p className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
                  Tus datos para generar cotización y pedido
                </p>

                {error && (
                  <div className="rounded-xl border border-rose-500/35 bg-rose-500/12 px-3 py-2 text-xs text-rose-200">
                    {error}
                  </div>
                )}

                <div className="space-y-1">
                  <Label htmlFor="co-name">Nombre completo *</Label>
                  <Input
                    id="co-name"
                    value={customer.name}
                    onChange={(e) => setCustomer({ ...customer, name: e.target.value })}
                    placeholder="Ej. Abril Martínez"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label htmlFor="co-phone">WhatsApp *</Label>
                    <Input
                      id="co-phone"
                      type="tel"
                      value={customer.phone}
                      onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                      placeholder="Ej. 55 1234 5678"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="co-email">Correo (opcional)</Label>
                    <Input
                      id="co-email"
                      type="email"
                      value={customer.email}
                      onChange={(e) => setCustomer({ ...customer, email: e.target.value })}
                      placeholder="correo@ejemplo.com"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label htmlFor="co-company">Empresa / Evento (opcional)</Label>
                    <Input
                      id="co-company"
                      value={customer.company}
                      onChange={(e) => setCustomer({ ...customer, company: e.target.value })}
                      placeholder="Nombre de empresa"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="co-date">Fecha deseada (opcional)</Label>
                    <Input
                      id="co-date"
                      type="date"
                      value={customer.deliveryDate}
                      onChange={(e) => setCustomer({ ...customer, deliveryDate: e.target.value })}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="co-notes">Comentarios o dirección (opcional)</Label>
                  <Input
                    id="co-notes"
                    value={customer.notes}
                    onChange={(e) => setCustomer({ ...customer, notes: e.target.value })}
                    placeholder="Envío, empaque de regalo, horario de entrega..."
                  />
                </div>
              </form>
            </div>
          )}
        </div>

        {/* Footer CTA */}
        {!confirmed && cartItems.length > 0 && (
          <div className="border-t border-white/[0.08] bg-slate-950/80 p-5">
            <Button type="submit" form="cart-checkout-form" size="lg" className="w-full">
              <CheckCircle2 className="h-4 w-4" />
              Confirmar Pedido y Generar Cotización PDF
            </Button>
          </div>
        )}
      </aside>
    </div>
  )
}
