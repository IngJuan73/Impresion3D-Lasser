import { useEffect, useState } from 'react'
import { Check, Copy, Landmark } from 'lucide-react'
import BrandLogo from './BrandLogo'
import { copyTextToClipboard } from '../lib/clipboard'
import { formatMXN } from '../lib/pricing'

/**
 * Pantalla rápida de pago SPEI que se abre al tocar el botón "Copiar CLABE" dentro del PDF.
 * Copia automáticamente los 18 dígitos al portapapeles y ofrece botón grande de 1 toque.
 */
export default function CopyClabeLanding({ params }) {
  const [copied, setCopied] = useState(false)
  const clabe = String(params.get('clabe') || '').replace(/\s+/g, '')
  const titular = params.get('titular') || 'Juan Pablo Dominguez Barajas'
  const banco = params.get('banco') || 'Scotiabank'
  const folio = params.get('folio') || ''
  const monto = Number(params.get('monto') || 0)
  const brand = params.get('empresa') || 'Ingeniebros 3D'

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(clabe)
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 3000)
    }
  }

  useEffect(() => {
    if (!clabe) return
    copyTextToClipboard(clabe).then((ok) => {
      if (ok) setCopied(true)
    })
  }, [clabe])

  return (
    <div className="flex min-h-screen items-center justify-center p-4 text-slate-100">
      <div className="studio-card animate-fade-up w-full max-w-md overflow-hidden rounded-3xl">
        <div className="h-1.5 w-full bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500" />
        <div className="space-y-5 p-6">
          <div className="flex items-center gap-3.5">
            <BrandLogo className="h-12 w-12 shrink-0" />
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-400">
                Transferencia SPEI
              </p>
              <h1 className="font-display text-xl font-extrabold text-white">{brand}</h1>
            </div>
          </div>

          <div className="studio-well space-y-3 rounded-2xl p-4 text-sm">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
              <Landmark className="h-4 w-4 text-amber-400" />
              <span>Datos Bancarios</span>
            </div>

            <div>
              <p className="text-[11px] text-slate-400">Titular de la cuenta</p>
              <p className="font-bold text-white">{titular}</p>
            </div>

            <div>
              <p className="text-[11px] text-slate-400">CLABE Interbancaria (18 dígitos)</p>
              <p className="mt-1 select-all rounded-xl border border-amber-400/30 bg-slate-950 px-3.5 py-2.5 text-center font-mono text-lg font-extrabold tracking-wider text-amber-300">
                {clabe}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1 text-xs">
              <div>
                <p className="text-slate-400">Banco</p>
                <p className="mt-0.5 inline-flex items-center gap-1.5 font-bold text-white">
                  <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
                  {banco}
                </p>
              </div>
              {folio && (
                <div className="text-right">
                  <p className="text-slate-400">Concepto / Folio</p>
                  <p className="mt-0.5 font-mono font-bold text-white">{folio}</p>
                </div>
              )}
            </div>

            {monto > 0 && (
              <div className="flex items-center justify-between border-t border-white/[0.08] pt-2.5 text-xs">
                <span className="text-slate-400">Total de cotización</span>
                <span className="font-mono text-sm font-extrabold text-emerald-400">
                  {formatMXN(monto)}
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="btn-laser flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-extrabold"
          >
            {copied ? (
              <>
                <Check className="h-5 w-5" />
                ¡CLABE Copiada! Pégala en tu app bancaria
              </>
            ) : (
              <>
                <Copy className="h-5 w-5" />
                Copiar CLABE ({clabe})
              </>
            )}
          </button>

          <p className="text-center text-xs text-slate-400">
            Al terminar tu transferencia, comparte tu comprobante por WhatsApp indicando tu folio{' '}
            {folio ? <strong className="font-mono text-slate-200">{folio}</strong> : ''}. Quedamos
            atentos.
          </p>
        </div>
      </div>
    </div>
  )
}
