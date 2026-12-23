import { useMemo, useRef, useState } from 'react'
import {
  Building2,
  Check,
  Copy,
  CopyPlus,
  DollarSign,
  FilePlus2,
  FolderOpen,
  Mail,
  Maximize2,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Printer,
  Puzzle,
  Search,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import BreakdownOrderSummaryCard from './BreakdownOrderSummaryCard'
import ColoredTumblerImage from './ColoredTumblerImage'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import {
  ORDER_STATUSES,
  getEngravingFontMeta,
  getEngravingPositionLabel,
  getStatusMeta,
} from '../data/catalog'
import {
  buildWhatsAppDirectUrl,
  buildWhatsAppQuoteText,
  calculateItemTotals,
  formatCleanDesignName,
  formatMXN,
  getItemBreakdownLabels,
  isBreakdownOrder,
} from '../lib/pricing'
import { shareQuotePdfViaWhatsApp } from '../lib/generateQuotePdf'

export default function ClientsFolderView({
  clients,
  orders,
  business,
  selectedClientId,
  onSelectClient,
  onCreateClient,
  onEditClient,
  onDeleteClient,
  onStartOrderForClient,
  onEditOrder,
  onDuplicateOrder,
  onOpenPaymentModal,
  onViewQuote,
  onChangeOrderStatus,
  onOpenImageLightbox,
}) {
  const [search, setSearch] = useState('')
  const [copiedOrderId, setCopiedOrderId] = useState('')
  const detailRef = useRef(null)

  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return clients
    return clients.filter((c) =>
      [c.name, c.phone, c.email, c.company, c.notes]
        .filter(Boolean)
        .some((field) => field.toLowerCase().includes(q)),
    )
  }, [clients, search])

  const activeClient = useMemo(() => {
    return clients.find((c) => c.id === selectedClientId) || filteredClients[0] || null
  }, [clients, filteredClients, selectedClientId])

  const clientOrders = useMemo(() => {
    if (!activeClient) return []
    return orders
      .filter((o) => o.clientId === activeClient.id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  }, [orders, activeClient])

  const clientMetrics = useMemo(() => {
    const totalQuoted = clientOrders
      .filter((o) => o.status !== 'cancelado')
      .reduce((acc, o) => acc + (o.totals?.total || 0), 0)
    const totalBalance = clientOrders
      .filter((o) => o.status !== 'cancelado' && o.status !== 'entregado')
      .reduce((acc, o) => acc + (o.totals?.balanceDue || 0), 0)
    const totalUnits = clientOrders
      .filter((o) => o.status !== 'cancelado')
      .reduce((acc, o) => acc + (o.totals?.totalUnits || 0), 0)
    return { totalQuoted, totalBalance, totalUnits }
  }, [clientOrders])

  const statusOptions = useMemo(
    () =>
      ORDER_STATUSES.map((st) => ({
        value: st.id,
        label: st.label,
        dotClass: st.dotClass,
      })),
    [],
  )

  const handleSelectClientCard = (id) => {
    onSelectClient(id)
    if (window.innerWidth < 1024 && detailRef.current) {
      window.setTimeout(() => {
        detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 60)
    }
  }

  const handleCopyWhatsApp = async (order) => {
    const text = buildWhatsAppQuoteText(order, activeClient, business)
    try {
      await navigator.clipboard.writeText(text)
      setCopiedOrderId(order.id)
      setTimeout(() => setCopiedOrderId(''), 2000)
    } catch {
      window.prompt('Copia el resumen de la cotización:', text)
    }
  }

  const handleSendDirectWhatsApp = async (order) => {
    try {
      await shareQuotePdfViaWhatsApp({
        order,
        client: activeClient,
        business,
        includeBankDetails: business?.showBankDetailsInQuote !== false,
      })
    } catch {
      handleCopyWhatsApp(order)
    }
  }

  const clientWhatsAppChatUrl = buildWhatsAppDirectUrl(
    activeClient?.phone,
    `Hola ${activeClient?.name || ''}, te escribimos de ${business?.name || 'Ingeniebros 3D'}.`,
  )

  return (
    <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
      {/* Lista izquierda: Carpeta de clientes */}
      <section className="lg:col-span-4 xl:col-span-4">
        <Card className="p-5 sm:p-6 lg:sticky lg:top-24">
          <div className="mb-5 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-extrabold text-white">Carpeta de Clientes</h2>
              <p className="text-xs text-slate-400">
                {clients.length} {clients.length === 1 ? 'cliente registrado' : 'clientes registrados'}
              </p>
            </div>
            <Button size="sm" onClick={onCreateClient}>
              <Plus className="h-4 w-4" />
              Nuevo
            </Button>
          </div>

          <div className="relative mb-3">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar cliente, teléfono o empresa..."
              className="pl-9"
            />
          </div>

          <div className="max-h-[620px] space-y-2 overflow-y-auto pr-1">
            {filteredClients.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-800 p-6 text-center">
                <FolderOpen className="mx-auto mb-2 h-8 w-8 text-slate-600" />
                <p className="text-sm font-medium text-slate-300">No se encontraron clientes</p>
                <p className="mt-1 text-xs text-slate-500">
                  Crea una carpeta nueva para comenzar a levantar pedidos.
                </p>
              </div>
            ) : (
              filteredClients.map((client) => {
                const cOrders = orders.filter((o) => o.clientId === client.id)
                const pendingBal = cOrders
                  .filter((o) => o.status !== 'cancelado' && o.status !== 'entregado')
                  .reduce((acc, o) => acc + (o.totals?.balanceDue || 0), 0)
                const isSelected = activeClient?.id === client.id
                const initials = client.name
                  .split(' ')
                  .slice(0, 2)
                  .map((p) => p[0])
                  .join('')
                  .toUpperCase()

                return (
                  <button
                    key={client.id}
                    type="button"
                    onClick={() => handleSelectClientCard(client.id)}
                    className={`w-full rounded-xl border p-3 text-left transition ${
                      isSelected
                        ? 'border-amber-400/45 bg-gradient-to-r from-amber-500/14 via-amber-500/8 to-transparent shadow-sm'
                        : 'border-white/[0.06] bg-slate-950/55 hover:border-white/[0.14] hover:bg-slate-900/80'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold ${
                          isSelected
                            ? 'bg-gradient-to-br from-amber-300 to-orange-500 text-slate-950 shadow-md shadow-amber-500/20'
                            : 'bg-slate-800/90 text-slate-200 ring-1 ring-white/[0.06]'
                        }`}
                      >
                        {initials || <User className="h-4 w-4" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-sm font-semibold text-white">{client.name}</p>
                          <span className="shrink-0 rounded-full bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-300">
                            {cOrders.length} {cOrders.length === 1 ? 'pedido' : 'pedidos'}
                          </span>
                        </div>
                        {client.company && (
                          <p className="truncate text-xs text-amber-300/90">{client.company}</p>
                        )}
                        <div className="mt-0.5 flex items-center justify-between gap-2">
                          <p className="truncate text-xs text-slate-400">
                            {client.phone || 'Sin teléfono'}
                          </p>
                          {pendingBal > 0 && (
                            <span className="shrink-0 text-[10px] font-bold text-amber-400">
                              Saldo {formatMXN(pendingBal)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </Card>
      </section>

      {/* Panel derecho: Expediente del cliente */}
      <section ref={detailRef} className="scroll-mt-24 lg:col-span-8 xl:col-span-8">
        {!activeClient ? (
          <div className="flex h-full min-h-[420px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-8 text-center">
            <FolderOpen className="mb-3 h-12 w-12 text-amber-400/70" />
            <h3 className="text-lg font-bold text-white">Selecciona o crea una carpeta de cliente</h3>
            <p className="mt-1 max-w-md text-sm text-slate-400">
              Aquí verás su historial de pedidos, los termos solicitados, qué grabado láser eligió y
              sus cotizaciones listas para imprimir o enviar por WhatsApp.
            </p>
            <button
              type="button"
              onClick={onCreateClient}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400"
            >
              <Plus className="h-4 w-4" />
              Crear primer cliente
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Cabecera del expediente */}
            <div className="studio-card overflow-hidden rounded-2xl">
              <div className="h-1 w-full bg-gradient-to-r from-amber-400 via-amber-500/80 to-transparent" />
              <div className="p-6 sm:p-7">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1.5">
                  <Badge>
                    <FolderOpen className="h-3.5 w-3.5" />
                    Expediente de Cliente
                  </Badge>
                  <h2 className="font-display text-2xl font-extrabold tracking-tight text-white">
                    {activeClient.name}
                  </h2>

                  <div className="flex flex-wrap gap-x-4 gap-y-1.5 pt-1 text-xs text-slate-300">
                    {activeClient.company && (
                      <span className="inline-flex items-center gap-1.5">
                        <Building2 className="h-3.5 w-3.5 text-slate-400" />
                        {activeClient.company}
                      </span>
                    )}
                    {activeClient.phone && (
                      <span className="inline-flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5 text-slate-400" />
                        {activeClient.phone}
                      </span>
                    )}
                    {activeClient.email && (
                      <span className="inline-flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5 text-slate-400" />
                        {activeClient.email}
                      </span>
                    )}
                  </div>

                  {activeClient.notes && (
                    <p className="studio-well mt-2 rounded-xl px-3 py-2 text-xs text-slate-400">
                      {activeClient.notes}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button onClick={() => onStartOrderForClient(activeClient.id, 'termo-laser')}>
                    <FilePlus2 className="h-4 w-4" />
                    Cotizar Termo
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => onStartOrderForClient(activeClient.id, 'impresion-3d')}
                  >
                    <Puzzle className="h-4 w-4 text-sky-400" />
                    Cotizar Desglosado
                  </Button>
                  {clientWhatsAppChatUrl && (
                    <a
                      href={clientWhatsAppChatUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/12 px-3 text-xs font-bold text-emerald-300 transition hover:bg-emerald-500/20"
                      title="Abrir chat de WhatsApp con este cliente"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp
                    </a>
                  )}
                  <Button variant="secondary" onClick={() => onEditClient(activeClient)}>
                    <Pencil className="h-3.5 w-3.5" />
                    Editar
                  </Button>
                  <Button
                    variant="destructive"
                    size="icon"
                    onClick={() => onDeleteClient(activeClient)}
                    title="Eliminar carpeta del cliente"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              {/* KPIs del cliente */}
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="studio-well rounded-xl p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                    Pedidos / Termos
                  </p>
                  <p className="mt-1 font-display text-xl font-extrabold tabular-nums text-white">
                    {clientOrders.length}{' '}
                    <span className="text-xs font-medium text-slate-400">
                      ({clientMetrics.totalUnits} pzas)
                    </span>
                  </p>
                </div>
                <div className="studio-well rounded-xl p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                    Total Cotizado
                  </p>
                  <p className="mt-1 font-display text-xl font-extrabold tabular-nums text-emerald-400">
                    {formatMXN(clientMetrics.totalQuoted)}
                  </p>
                </div>
                <div className="studio-well rounded-xl p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                    Saldo Pendiente
                  </p>
                  <p className="mt-1 font-display text-xl font-extrabold tabular-nums text-amber-400">
                    {formatMXN(clientMetrics.totalBalance)}
                  </p>
                </div>
              </div>
              </div>
            </div>

            {/* Historial de pedidos del cliente */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300">
                  Pedidos y Cotizaciones en esta carpeta
                </h3>
              </div>

              {clientOrders.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-8 text-center">
                  <p className="text-sm font-semibold text-slate-300">
                    Aún no hay pedidos para {activeClient.name}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Levanta su primer pedido de termo con o sin grabado láser y genera la cotización
                    al momento.
                  </p>
                  <button
                    type="button"
                    onClick={() => onStartOrderForClient(activeClient.id)}
                    className="mt-4 inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
                  >
                    <FilePlus2 className="h-4 w-4" />
                    Cotizar Termo Grabado Láser
                  </button>
                </div>
              ) : (
                clientOrders.map((order) => {
                  const statusMeta = getStatusMeta(order.status)
                  const isPaidOff = (order.totals?.balanceDue || 0) <= 0
                  return (
                    <article
                      key={order.id}
                      className="studio-card studio-card-hover rounded-2xl p-5 sm:p-6"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] pb-4">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <Badge variant="mono" className="rounded-lg px-2.5 py-1 text-xs">
                            {order.folio}
                          </Badge>
                          <span className="text-xs text-slate-400">
                            {new Date(order.createdAt).toLocaleDateString('es-MX', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                          <Select
                            size="pill"
                            value={order.status}
                            onValueChange={(next) => onChangeOrderStatus(order.id, next)}
                            options={statusOptions}
                            className="w-40"
                            triggerClassName={statusMeta.badgeClass}
                          />
                        </div>

                        <div className="text-right">
                          <p className="text-base font-extrabold text-white">
                            {formatMXN(order.totals?.total)}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            Pagado: {formatMXN(order.totals?.depositAmount)} ·{' '}
                            {isPaidOff ? (
                              <span className="font-bold text-emerald-400">Liquidado</span>
                            ) : (
                              <span className="font-semibold text-amber-300">
                                Saldo: {formatMXN(order.totals?.balanceDue)}
                              </span>
                            )}
                          </p>
                        </div>
                      </div>

                      {/* Qué pidió exactamente el cliente */}
                      <div className="mt-3 space-y-2.5">
                        {isBreakdownOrder(order) ? (
                          <BreakdownOrderSummaryCard
                            order={order}
                            onOpenImageLightbox={onOpenImageLightbox}
                          />
                        ) : (
                          order.items.map((item) => {
                          const calc = calculateItemTotals(item)
                          const fontMeta = getEngravingFontMeta(item.engravingFont)
                          const meta = getItemBreakdownLabels(item)
                          return (
                            <div
                              key={item.id}
                              className="studio-well flex flex-col gap-3 rounded-xl p-3 sm:flex-row"
                            >
                              <div className="product-stage flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl p-1.5">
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

                              <div className="min-w-0 flex-1 space-y-1.5">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <p className="text-sm font-bold text-white">
                                    {item.quantity}x {item.tumblerName}
                                  </p>
                                  <span className="text-xs font-bold text-emerald-400">
                                    {formatMXN(calc.lineSubtotal)}
                                  </span>
                                </div>
                                {item.itemKind !== 'impresion-3d' && item.tumblerColor && (
                                  <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-300">
                                    <span
                                      className="inline-block h-2.5 w-2.5 rounded-full border border-white/30"
                                      style={{ backgroundColor: item.tumblerColorHex || '#181a1f' }}
                                    />
                                    <span>Color: {item.tumblerColor}</span>
                                  </p>
                                )}

                                {item.hasLaserEngraving ? (
                                  <div className="rounded-lg border border-white/[0.08] border-l-2 border-l-amber-400 bg-slate-900/80 p-2.5 text-xs">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="inline-flex items-center gap-1 font-bold text-amber-300">
                                        <Sparkles className="h-3.5 w-3.5" />
                                        {meta.specTitle}
                                      </span>
                                      <span className="rounded bg-slate-900/70 px-1.5 py-0.5 text-[11px] text-slate-300">
                                        {getEngravingPositionLabel(item.engravingPosition)}
                                      </span>
                                      {meta.cleanDimensions && (
                                        <span className="rounded bg-slate-900/70 px-1.5 py-0.5 text-[11px] text-slate-300">
                                          {meta.cleanDimensions}
                                        </span>
                                      )}
                                    </div>

                                    {item.engravingText && (
                                      <p className="mt-1.5 text-slate-200">
                                        <span className="text-slate-400">Texto a grabar:</span>{' '}
                                        <strong className={`${fontMeta.className} text-sm text-white`}>
                                          “{item.engravingText}”
                                        </strong>{' '}
                                        <span className="text-[11px] text-slate-400">
                                          ({fontMeta.label})
                                        </span>
                                      </p>
                                    )}

                                    {(item.engravingDesignName || item.engravingDesignImage) && (
                                      <div className="mt-1.5 flex items-center gap-2">
                                        {item.engravingDesignImage && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              onOpenImageLightbox?.({
                                                image: item.engravingDesignImage,
                                                title: `Diseño: ${item.engravingDesignName || item.tumblerName}`,
                                                downloadName: `diseno-${order.folio}.png`,
                                              })
                                            }
                                            className="group relative h-10 w-10 overflow-hidden rounded border border-slate-700 bg-slate-900 p-0.5"
                                            title="Ampliar diseño"
                                          >
                                            <img
                                              src={item.engravingDesignImage}
                                              alt={item.engravingDesignName || 'Diseño'}
                                              className="h-full w-full object-contain"
                                            />
                                          </button>
                                        )}
                                        <span className="text-slate-200">
                                          <span className="text-slate-400">Diseño / Archivo:</span>{' '}
                                          {formatCleanDesignName(item.engravingDesignName) ||
                                            'Imagen cargada'}
                                        </span>
                                      </div>
                                    )}

                                    {item.engravingNotes && (
                                      <p className="mt-1 text-[11px] text-slate-300">
                                        <span className="text-slate-400">Indicaciones:</span>{' '}
                                        {item.engravingNotes}
                                      </p>
                                    )}

                                    {item.proposal360Image && (
                                      <div className="mt-2 space-y-1">
                                        <div className="flex items-center justify-between gap-2">
                                          <p className="text-[11px] font-bold text-amber-300">
                                            Propuesta 360° (FRENTE · IZQUIERDA · REVERSO · DERECHA):
                                          </p>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              onOpenImageLightbox?.({
                                                image: item.proposal360Image,
                                                title: `Propuesta 360° — ${order.folio} (${item.tumblerName})`,
                                                downloadName: `propuesta-360-${order.folio}.png`,
                                              })
                                            }
                                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-200 hover:underline"
                                          >
                                            <Maximize2 className="h-3 w-3" />
                                            Ampliar / Descargar
                                          </button>
                                        </div>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            onOpenImageLightbox?.({
                                              image: item.proposal360Image,
                                              title: `Propuesta 360° — ${order.folio} (${item.tumblerName})`,
                                              downloadName: `propuesta-360-${order.folio}.png`,
                                            })
                                          }
                                          className="block w-full overflow-hidden rounded-lg border border-amber-500/30 bg-[#ddd7cf] transition hover:border-amber-400"
                                        >
                                          <img
                                            src={item.proposal360Image}
                                            alt="Propuesta 360° 4 vistas"
                                            className="block h-auto w-full"
                                          />
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                ) : item.itemKind === 'impresion-3d' ? (
                                  <div className="rounded-lg border border-white/[0.08] border-l-2 border-l-sky-400 bg-slate-900/80 p-2.5 text-xs space-y-1">
                                    <p className="font-bold text-sky-300">{meta.specTitle}</p>
                                    {item.engravingDesignName && (
                                      <p className="text-slate-300">{item.engravingDesignName}</p>
                                    )}
                                    {item.engravingText && (
                                      <p className="text-slate-200">
                                        <span className="text-slate-400">Texto / Enlace:</span>{' '}
                                        <strong>{item.engravingText}</strong>
                                      </p>
                                    )}
                                    {item.engravingNotes && (
                                      <p className="text-[11px] text-slate-400">
                                        {item.engravingNotes}
                                      </p>
                                    )}
                                  </div>
                                ) : (
                                  <p className="text-xs text-slate-400">
                                    Grabado en Láser: <strong className="text-slate-300">No</strong>{' '}
                                    (solo termo liso sin personalización).
                                  </p>
                                )}
                              </div>
                            </div>
                          )
                        })
                        )}
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Button
                            variant="success"
                            size="sm"
                            onClick={() => onOpenPaymentModal?.(order)}
                          >
                            <DollarSign className="h-3.5 w-3.5" />
                            {isPaidOff ? 'Pagos' : 'Abonar / Liquidar'}
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => onDuplicateOrder?.(order)}
                            title="Crear nuevo pedido basado en este"
                          >
                            <CopyPlus className="h-3.5 w-3.5" />
                            Repetir
                          </Button>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            variant="success"
                            size="sm"
                            onClick={() => handleSendDirectWhatsApp(order)}
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            PDF WhatsApp
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => handleCopyWhatsApp(order)}
                          >
                            {copiedOrderId === order.id ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-400" />
                                Copiado
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                Copiar
                              </>
                            )}
                          </Button>
                          <Button variant="secondary" size="sm" onClick={() => onEditOrder(order)}>
                            <Pencil className="h-3.5 w-3.5" />
                            Editar
                          </Button>
                          <Button variant="amberSoft" size="sm" onClick={() => onViewQuote(order)}>
                            <Printer className="h-3.5 w-3.5" />
                            Cotización / PDF
                          </Button>
                        </div>
                      </div>
                    </article>
                  )
                })
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
