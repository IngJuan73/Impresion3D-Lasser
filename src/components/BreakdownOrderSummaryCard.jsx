import { Box, Maximize2, Package, Puzzle, Sparkles, Wrench } from 'lucide-react'
import { calculateItemTotals, formatMXN, splitBreakdownItems } from '../lib/pricing'

export default function BreakdownOrderSummaryCard({ order, onOpenImageLightbox }) {
  const projectMeta = order.projectMeta || order.totals?.projectMeta || {}
  const { pieces, accessories } = splitBreakdownItems(order.items || [])

  return (
    <div className="space-y-3">
      {/* Cabecera del proyecto */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-400/25 bg-sky-500/10 px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <Puzzle className="h-4 w-4 shrink-0 text-sky-400" />
          <div>
            <p className="text-sm font-extrabold text-white">
              {projectMeta.projectName || 'Cotización Desglosada por Pieza'}
            </p>
            {projectMeta.projectSubtitle && (
              <p className="text-[11px] text-slate-300">{projectMeta.projectSubtitle}</p>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
          <span className="rounded-full bg-slate-950/75 px-2.5 py-0.5 text-amber-300">
            {pieces.length} {pieces.length === 1 ? 'pieza' : 'piezas'}
          </span>
          {accessories.length > 0 && (
            <span className="rounded-full bg-slate-950/75 px-2.5 py-0.5 text-sky-300">
              {accessories.length} {accessories.length === 1 ? 'accesorio' : 'accesorios'}
            </span>
          )}
        </div>
      </div>

      {/* Piezas desglosadas */}
      {pieces.length > 0 && (
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {pieces.map((piece, idx) => {
            const calc = calculateItemTotals(piece)
            return (
              <div key={piece.id} className="studio-well flex gap-3 rounded-xl p-3">
                <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/[0.08] bg-slate-900 p-1">
                  {piece.tumblerImage ? (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenImageLightbox?.({
                          image: piece.tumblerImage,
                          title: `${order.folio} · Pieza #${idx + 1}: ${piece.tumblerName}`,
                          downloadName: `pieza-${idx + 1}-${order.folio}.png`,
                        })
                      }
                      className="group relative h-full w-full"
                      title="Ampliar imagen"
                    >
                      <img
                        src={piece.tumblerImage}
                        alt={piece.tumblerName}
                        className="h-full w-full object-contain"
                      />
                      <span className="absolute right-0.5 bottom-0.5 rounded bg-slate-950/80 p-0.5 text-amber-300 opacity-0 transition group-hover:opacity-100">
                        <Maximize2 className="h-3 w-3" />
                      </span>
                    </button>
                  ) : (
                    <Box className="h-7 w-7 text-slate-600" />
                  )}
                  <span className="absolute top-0.5 left-0.5 rounded bg-slate-950/85 px-1 font-mono text-[9px] font-bold text-amber-300">
                    #{idx + 1}
                  </span>
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-bold text-white">
                      {piece.quantity}x {piece.tumblerName}
                    </p>
                    <span className="shrink-0 text-xs font-extrabold text-emerald-400">
                      {formatMXN(calc.lineSubtotal)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    {piece.tumblerColor && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-slate-900 px-2 py-0.5 text-slate-200">
                        <span
                          className="h-2.5 w-2.5 rounded-full border border-white/30"
                          style={{ backgroundColor: piece.tumblerColorHex || '#18181b' }}
                        />
                        {piece.tumblerColor}
                      </span>
                    )}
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
                  </div>
                  {piece.specsNotes && (
                    <p className="line-clamp-2 text-[11px] text-slate-400">{piece.specsNotes}</p>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Accesorios y componentes abajo */}
      {accessories.length > 0 && (
        <div className="rounded-xl border border-white/[0.07] bg-slate-950/70 p-3 space-y-2">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-sky-300">
            <Wrench className="h-3.5 w-3.5" />
            Accesorios y componentes para completar la pieza
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {accessories.map((acc, idx) => {
              const calc = calculateItemTotals(acc)
              return (
                <div
                  key={acc.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.06] bg-slate-900/75 px-2.5 py-2 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    {acc.tumblerImage ? (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenImageLightbox?.({
                            image: acc.tumblerImage,
                            title: `Accesorio: ${acc.tumblerName}`,
                            downloadName: `accesorio-${idx + 1}-${order.folio}.png`,
                          })
                        }
                        className="h-8 w-8 shrink-0 overflow-hidden rounded border border-slate-700 bg-slate-950 p-0.5"
                      >
                        <img
                          src={acc.tumblerImage}
                          alt={acc.tumblerName}
                          className="h-full w-full object-contain"
                        />
                      </button>
                    ) : (
                      <Package className="h-4 w-4 shrink-0 text-sky-400/80" />
                    )}
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-white">
                        {acc.quantity} {acc.unitLabel || 'pza'} · {acc.tumblerName}
                      </p>
                      {(acc.tumblerColor || acc.category) && (
                        <p className="truncate text-[10px] text-slate-400">
                          {[acc.category, acc.tumblerColor].filter(Boolean).join(' · ')}
                        </p>
                      )}
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-bold text-emerald-400">
                    {formatMXN(calc.lineSubtotal)}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Vista de cómo se vería armada */}
      {(projectMeta.assembledImage || projectMeta.assembledNotes) && (
        <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" />
              Vista de cómo se vería armada
            </p>
            {projectMeta.assembledImage && (
              <button
                type="button"
                onClick={() =>
                  onOpenImageLightbox?.({
                    image: projectMeta.assembledImage,
                    title: `Pieza armada — ${projectMeta.projectName || order.folio}`,
                    downloadName: `pieza-armada-${order.folio}.png`,
                  })
                }
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-200 hover:underline"
              >
                <Maximize2 className="h-3 w-3" />
                Ampliar / Descargar
              </button>
            )}
          </div>

          <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center">
            {projectMeta.assembledImage && (
              <button
                type="button"
                onClick={() =>
                  onOpenImageLightbox?.({
                    image: projectMeta.assembledImage,
                    title: `Pieza armada — ${projectMeta.projectName || order.folio}`,
                    downloadName: `pieza-armada-${order.folio}.png`,
                  })
                }
                className="block h-32 w-full shrink-0 overflow-hidden rounded-lg border border-emerald-500/30 bg-slate-950/90 p-1 sm:w-44"
              >
                <img
                  src={projectMeta.assembledImage}
                  alt="Vista de la pieza final armada"
                  className="h-full w-full object-contain"
                />
              </button>
            )}
            <div className="min-w-0 flex-1 space-y-1 text-xs">
              {projectMeta.assembledNotes && (
                <p className="text-slate-200">{projectMeta.assembledNotes}</p>
              )}
              {Number(projectMeta.assemblyCost) > 0 && (
                <p className="text-[11px] text-emerald-300 font-semibold">
                  {projectMeta.assemblyLabel || 'Armado / Ensamble'}:{' '}
                  {formatMXN(projectMeta.assemblyCost)}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
