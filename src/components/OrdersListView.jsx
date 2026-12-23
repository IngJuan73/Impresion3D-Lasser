import { useMemo, useState } from 'react'
import {
  Check,
  Copy,
  CopyPlus,
  DollarSign,
  FilePlus2,
  FolderOpen,
  Maximize2,
  MessageCircle,
  Pencil,
  Printer,
  Puzzle,
  Search,
  Sparkles,
  Trash2,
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
  buildWhatsAppQuoteText,
  calculateItemTotals,
  formatCleanDesignName,
  formatMXN,
  getItemBreakdownLabels,
  isBreakdownOrder,
} from '../lib/pricing'
import { shareQuotePdfViaWhatsApp } from '../lib/generateQuotePdf'

export default function OrdersListView({
  orders,
  clients,
  business,
  onNewOrder,
  onNewBreakdownOrder,
  onEditOrder,
  onDuplicateOrder,
  onOpenPaymentModal,
  onDeleteOrder,
  onViewQuote,
  onChangeOrderStatus,
  onOpenClientFolder,
  onOpenImageLightbox,
}) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [laserFilter, setLaserFilter] = useState('all')
  const [copiedId, setCopiedId] = useState('')

  const statusOptions = useMemo(
    () =>
      ORDER_STATUSES.map((st) => ({
        value: st.id,
        label: st.label,
        dotClass: st.dotClass,
      })),
    [],
  )

  const laserFilterOptions = [
    { value: 'all', label: 'Tipo: Todos' },
    { value: 'breakdown', label: 'Desglose por pieza / 3D' },
    { value: 'laser', label: 'Termos con grabado láser' },
    { value: 'plain', label: 'Termos lisos' },
  ]

  const clientMap = useMemo(() => {
    const map = new Map()
    clients.forEach((c) => map.set(c.id, c))
    return map
  }, [clients])

  const statusCounts = useMemo(() => {
    const counts = { all: orders.length }
    for (const st of ORDER_STATUSES) counts[st.id] = 0
    for (const o of orders) {
      counts[o.status] = (counts[o.status] || 0) + 1
    }
    return counts
  }, [orders])

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase()
    return [...orders]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .filter((order) => {
        if (statusFilter !== 'all' && order.status !== statusFilter) return false
        const breakdown = isBreakdownOrder(order)
        const hasAnyLaser = !breakdown && order.items.some((i) => i.hasLaserEngraving)
        if (laserFilter === 'breakdown' && !breakdown) return false
        if (laserFilter === 'laser' && !hasAnyLaser) return false
        if (laserFilter === 'plain' && (breakdown || hasAnyLaser)) return false

        if (!q) return true
        const client = clientMap.get(order.clientId)
        const haystack = [
          order.folio,
          client?.name,
          client?.company,
          client?.phone,
          order.generalNotes,
          order.projectMeta?.projectName,
          order.projectMeta?.projectSubtitle,
          ...order.items.flatMap((i) => [
            i.tumblerName,
            i.tumblerColor,
            i.material,
            i.category,
            i.specsNotes,
            i.engravingText,
            i.engravingDesignName,
            i.engravingTypeLabel,
            i.engravingNotes,
          ]),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        return haystack.includes(q)
      })
  }, [orders, statusFilter, laserFilter, search, clientMap])

  const stats = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== 'cancelado')
    const totalSales = activeOrders.reduce((acc, o) => acc + (o.totals?.total || 0), 0)
    const pendingBalance = activeOrders
      .filter((o) => o.status !== 'entregado')
      .reduce((acc, o) => acc + (o.totals?.balanceDue || 0), 0)
    const inLaser = orders.filter(
      (o) => o.status === 'en-diseno' || o.status === 'en-grabado',
    ).length
    const totalUnits = activeOrders.reduce((acc, o) => acc + (o.totals?.totalUnits || 0), 0)
    return { totalSales, pendingBalance, inLaser, totalUnits }
  }, [orders])

  const handleCopyWhatsApp = async (order) => {
    const client = clientMap.get(order.clientId)
    const text = buildWhatsAppQuoteText(order, client, business)
    try {
      await navigator.clipboard.writeText(text)
      setCopiedId(order.id)
      setTimeout(() => setCopiedId(''), 2000)
    } catch {
      window.prompt('Copia la cotización para WhatsApp:', text)
    }
  }

  const handleSendDirectWhatsApp = async (order) => {
    const client = clientMap.get(order.clientId)
    try {
      await shareQuotePdfViaWhatsApp({
        order,
        client,
        business,
        includeBankDetails: business?.showBankDetailsInQuote !== false,
      })
    } catch {
      handleCopyWhatsApp(order)
    }
  }

  return (
    <div className="space-y-7">
      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="studio-card rounded-2xl p-5">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
            Pedidos Registrados
          </p>
          <p className="mt-1.5 font-display text-2xl font-extrabold tabular-nums text-white">
            {orders.length}{' '}
            <span className="text-xs font-medium text-slate-400">({stats.totalUnits} termos)</span>
          </p>
        </div>
        <div className="studio-card rounded-2xl p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
            En Diseño / Láser
          </p>
          <p className="mt-1.5 font-display text-2xl font-extrabold tabular-nums text-amber-400">
            {stats.inLaser}
          </p>
        </div>
        <div className="studio-card rounded-2xl p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
            Total Cotizado Activo
          </p>
          <p className="mt-1.5 font-display text-2xl font-extrabold tabular-nums text-emerald-400">
            {formatMXN(stats.totalSales)}
          </p>
        </div>
        <div className="studio-card rounded-2xl p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
            Saldo por Cobrar
          </p>
          <p className="mt-1.5 font-display text-2xl font-extrabold tabular-nums text-sky-400">
            {formatMXN(stats.pendingBalance)}
          </p>
        </div>
      </div>

      {/* Buscador + Chips de estatus rápidos */}
      <Card className="space-y-4 p-5 sm:p-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por folio, cliente, termo o texto de grabado..."
              className="pl-9"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              size="sm"
              value={laserFilter}
              onValueChange={setLaserFilter}
              options={laserFilterOptions}
              className="w-48"
            />

            <Button size="sm" onClick={onNewOrder} className="h-9 px-4">
              <FilePlus2 className="h-4 w-4" />
              Termo Láser
            </Button>
            {onNewBreakdownOrder && (
              <Button variant="secondary" size="sm" onClick={onNewBreakdownOrder} className="h-9 px-4">
                <Puzzle className="h-4 w-4 text-sky-400" />
                Cotizar Desglosado
              </Button>
            )}
          </div>
        </div>

        {/* Chips rápidos por estatus con contador */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`rounded-full px-3 py-1 text-xs font-bold transition ${
              statusFilter === 'all'
                ? 'bg-amber-500 text-slate-950'
                : 'border border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700'
            }`}
          >
            Todos ({statusCounts.all})
          </button>
          {ORDER_STATUSES.map((st) => {
            const count = statusCounts[st.id] || 0
            const active = statusFilter === st.id
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                  active
                    ? st.badgeClass
                    : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${st.dotClass}`} />
                <span>{st.label}</span>
                {count > 0 && <span className="opacity-75">({count})</span>}
              </button>
            )
          })}
        </div>
      </Card>

      {/* Lista de pedidos */}
      {filteredOrders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-10 text-center">
          <p className="text-base font-bold text-slate-200">No hay pedidos que coincidan</p>
          <p className="mt-1 text-xs text-slate-400">
            Prueba cambiando los filtros o levanta un nuevo pedido de termo grabado láser.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {(statusFilter !== 'all' || laserFilter !== 'all' || search) && (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('all')
                  setLaserFilter('all')
                  setSearch('')
                }}
                className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
              >
                Limpiar filtros
              </button>
            )}
            <button
              type="button"
              onClick={onNewOrder}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
            >
              <FilePlus2 className="h-4 w-4" />
              Levantar pedido
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const client = clientMap.get(order.clientId)
            const statusMeta = getStatusMeta(order.status)
            const isPaidOff = (order.totals?.balanceDue || 0) <= 0

            return (
              <article
                key={order.id}
                className="studio-card studio-card-hover rounded-2xl p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.07] pb-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="mono" className="rounded-lg px-2.5 py-1 text-xs">
                        {order.folio}
                      </Badge>
                      <button
                        type="button"
                        onClick={() => client && onOpenClientFolder(client.id)}
                        className="inline-flex items-center gap-1.5 text-sm font-bold text-white hover:text-amber-300"
                      >
                        <FolderOpen className="h-4 w-4 text-amber-400" />
                        {client?.name || 'Cliente eliminado'}
                      </button>
                      {client?.company && (
                        <span className="text-xs text-slate-400">· {client.company}</span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                      <span>
                        Creado: {new Date(order.createdAt).toLocaleDateString('es-MX')}
                      </span>
                      {order.deliveryDate && (
                        <span className="text-slate-300">Entrega est.: {order.deliveryDate}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <Select
                      size="pill"
                      value={order.status}
                      onValueChange={(next) => onChangeOrderStatus(order.id, next)}
                      options={statusOptions}
                      className="w-40"
                      triggerClassName={statusMeta.badgeClass}
                    />

                    <div className="text-right">
                      <p className="text-lg font-extrabold text-white">
                        {formatMXN(order.totals?.total)}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {isPaidOff ? (
                          <span className="font-bold text-emerald-400">Liquidado</span>
                        ) : (
                          <>
                            Saldo:{' '}
                            <span className="font-semibold text-amber-300">
                              {formatMXN(order.totals?.balanceDue)}
                            </span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Partidas claramente visibles */}
                {isBreakdownOrder(order) ? (
                  <div className="mt-3.5">
                    <BreakdownOrderSummaryCard
                      order={order}
                      onOpenImageLightbox={onOpenImageLightbox}
                    />
                  </div>
                ) : (
                  <div className="mt-3.5 grid grid-cols-1 gap-3 lg:grid-cols-2">
                    {order.items.map((item) => {
                    const calc = calculateItemTotals(item)
                    const fontMeta = getEngravingFontMeta(item.engravingFont)
                    const meta = getItemBreakdownLabels(item)
                    return (
                      <div
                        key={item.id}
                        className="studio-well flex gap-3 rounded-xl p-3"
                      >
                        <div className="product-stage flex h-20 w-20 shrink-0 items-center justify-center rounded-xl p-1.5">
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
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-start justify-between gap-2">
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
                            <div className="rounded-lg border border-white/[0.08] border-l-2 border-l-amber-400 bg-slate-900/80 p-2 text-xs">
                              <p className="inline-flex items-center gap-1 font-bold text-amber-300">
                                <Sparkles className="h-3.5 w-3.5" />
                                {meta.specTitle}
                              </p>
                              {item.engravingText && (
                                <p className="mt-0.5 text-slate-200">
                                  Texto:{' '}
                                  <strong className={`${fontMeta.className} text-white`}>
                                    “{item.engravingText}”
                                  </strong>
                                </p>
                              )}
                              {(item.engravingDesignName || item.engravingDesignImage) && (
                                <div className="mt-1 flex items-center gap-2">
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
                                      className="h-8 w-8 overflow-hidden rounded border border-slate-700 bg-slate-900 p-0.5"
                                      title="Ampliar diseño"
                                    >
                                      <img
                                        src={item.engravingDesignImage}
                                        alt="Diseño"
                                        className="h-full w-full object-contain"
                                      />
                                    </button>
                                  )}
                                  <span className="truncate text-slate-300">
                                    {formatCleanDesignName(item.engravingDesignName) ||
                                      'Imagen adjunta'}
                                  </span>
                                </div>
                              )}
                              <p className="mt-0.5 text-[11px] text-slate-400">
                                {getEngravingPositionLabel(item.engravingPosition)}
                                {meta.cleanDimensions ? ` · ${meta.cleanDimensions}` : ''}
                              </p>
                              {item.proposal360Image && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onOpenImageLightbox?.({
                                      image: item.proposal360Image,
                                      title: `Propuesta 360° — ${order.folio} (${item.tumblerName})`,
                                      downloadName: `propuesta-360-${order.folio}.png`,
                                    })
                                  }
                                  className="group relative mt-2 block w-full overflow-hidden rounded-lg border border-amber-500/30 bg-[#ddd7cf]"
                                >
                                  <img
                                    src={item.proposal360Image}
                                    alt="Propuesta 360° 4 vistas"
                                    className="block h-auto w-full"
                                  />
                                  <span className="absolute right-1.5 bottom-1.5 inline-flex items-center gap-1 rounded-md bg-slate-950/80 px-2 py-0.5 text-[10px] font-bold text-amber-300 opacity-90 group-hover:opacity-100">
                                    <Maximize2 className="h-3 w-3" />
                                    Ampliar
                                  </span>
                                </button>
                              )}
                            </div>
                          ) : item.itemKind === 'impresion-3d' ? (
                            <div className="rounded-lg border border-white/[0.08] border-l-2 border-l-sky-400 bg-slate-900/80 p-2 text-xs space-y-0.5">
                              <p className="font-bold text-sky-300">{meta.specTitle}</p>
                              {item.engravingDesignName && (
                                <p className="text-slate-300">{item.engravingDesignName}</p>
                              )}
                              {item.engravingText && (
                                <p className="text-slate-200">{item.engravingText}</p>
                              )}
                            </div>
                          ) : (
                            <p className="text-xs text-slate-400">
                              Sin grabado láser (solo termo liso)
                            </p>
                          )}
                        </div>
                      </div>
                    )
                  })}
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-1">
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
                    <Button variant="secondary" size="sm" onClick={() => handleCopyWhatsApp(order)}>
                      {copiedId === order.id ? (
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
                    <Button
                      variant="destructive"
                      size="icon-sm"
                      onClick={() => onDeleteOrder(order)}
                      title="Eliminar pedido"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
