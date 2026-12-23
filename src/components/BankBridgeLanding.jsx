import { useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  CreditCard,
  ExternalLink,
  Loader2,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react'
import BrandLogo from './BrandLogo'
import { MercadoPagoLogo, MercadoPagoMethodsRow, SpeiLogo } from './PaymentLogos'
import { parseBankBridgeParams } from '../lib/bankBridge'
import {
  calculateMercadoPagoGross,
  checkMercadoPagoStatus,
  createMercadoPagoCheckout,
  isMercadoPagoRuntimeEnabled,
  verifyMercadoPagoPayment,
} from '../lib/mercadoPago'
import { buildWhatsAppDirectUrl, formatMXN } from '../lib/pricing'

/**
 * Pantalla de pago oficial con Mercado Pago Checkout Pro de Ingeniebros 3D.
 * Se abre al escanear el QR o tocar "Pagar con Mercado Pago" en la cotización PDF / WhatsApp.
 */
export default function BankBridgeLanding({ params }) {
  const data = useMemo(() => parseBankBridgeParams(params), [params])
  const hasPartialDeposit = data.recordedDeposit > 0 && data.balanceDue > 0
  const [payMode, setPayMode] = useState(hasPartialDeposit ? 'balance' : 'deposit') // 'deposit' | 'total' | 'balance'
  const [mpStatus, setMpStatus] = useState(() => ({
    configured: isMercadoPagoRuntimeEnabled(),
    sandbox: false,
    checking: !isMercadoPagoRuntimeEnabled(),
  }))
  const [mpBusy, setMpBusy] = useState(false)
  const [mpError, setMpError] = useState('')
  const [mpReturnState, setMpReturnState] = useState(() => {
    const rawStatus = params.get('mp_status') || params.get('collection_status') || ''
    const paymentId = params.get('payment_id') || params.get('collection_id') || ''
    if (!rawStatus && !paymentId) return null
    return {
      status: rawStatus || 'pending',
      paymentId,
      amount: 0,
      synced: false,
      verifying: Boolean(paymentId),
    }
  })

  const activeAmount = useMemo(() => {
    if (hasPartialDeposit) return data.balanceDue
    if (payMode === 'total') return data.total
    return data.suggestedAmount || data.total
  }, [hasPartialDeposit, payMode, data.balanceDue, data.total, data.suggestedAmount])

  const mpCalc = useMemo(() => calculateMercadoPagoGross(activeAmount), [activeAmount])

  const paymentModeLabel = useMemo(() => {
    if (hasPartialDeposit) return 'Saldo pendiente'
    if (payMode === 'total') return 'Liquidación total (100%)'
    return 'Anticipo'
  }, [hasPartialDeposit, payMode])

  useEffect(() => {
    document.title = data.folio
      ? `Pagar ${data.folio} · Mercado Pago · ${data.brand}`
      : `Pagar con Mercado Pago · ${data.brand}`
  }, [data.folio, data.brand])

  useEffect(() => {
    let active = true
    checkMercadoPagoStatus().then((res) => {
      if (active) setMpStatus({ ...res, checking: false })
    })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const paymentId = params.get('payment_id') || params.get('collection_id') || ''
    if (!paymentId) return
    let active = true
    verifyMercadoPagoPayment(paymentId).then((res) => {
      if (!active) return
      if (res?.ok) {
        setMpReturnState({
          status: res.status || 'approved',
          paymentId: res.paymentId || paymentId,
          amount: Number(res.amount || 0),
          synced: Boolean(res.sync?.synced),
          verifying: false,
        })
      } else {
        setMpReturnState((prev) => (prev ? { ...prev, verifying: false } : prev))
      }
    })
    return () => {
      active = false
    }
  }, [params])

  const handlePayWithMercadoPago = async () => {
    if (!(mpCalc.grossAmount > 0)) return
    setMpBusy(true)
    setMpError('')
    try {
      const res = await createMercadoPagoCheckout({
        folio: data.folio,
        brand: data.brand,
        amount: mpCalc.grossAmount,
        netAmount: mpCalc.netAmount,
        paymentType: paymentModeLabel,
        clientName: data.clientName,
        returnUrl: window.location.href,
      })
      window.location.href = res.checkoutUrl
    } catch (err) {
      setMpError(err?.message || 'No se pudo iniciar Mercado Pago. Intenta nuevamente.')
      setMpBusy(false)
    }
  }

  const whatsappConfirmUrl = useMemo(() => {
    const greeting = data.clientName
      ? `Hola *${data.brand}*, soy ${data.clientName} 👋`
      : `Hola *${data.brand}* 👋`
    const message = [
      greeting,
      '',
      `Realicé mi pago con Mercado Pago (${paymentModeLabel})${
        activeAmount > 0 ? ` por *${formatMXN(activeAmount)}*` : ''
      }${data.folio ? ` correspondiente al folio *${data.folio}*` : ''}.`,
      ...(mpReturnState?.paymentId ? [`ID de operación: #${mpReturnState.paymentId}`] : []),
    ].join('\n')

    if (data.businessPhone) {
      return buildWhatsAppDirectUrl(data.businessPhone, message)
    }
    return `https://wa.me/?text=${encodeURIComponent(message)}`
  }, [
    data.brand,
    data.clientName,
    data.folio,
    data.businessPhone,
    paymentModeLabel,
    activeAmount,
    mpReturnState?.paymentId,
  ])

  return (
    <div className="safe-pt safe-pb flex min-h-screen items-center justify-center px-4 py-6 text-slate-100">
      <div className="mx-auto w-full max-w-md">
        <div className="studio-card animate-fade-up overflow-hidden rounded-3xl">
          <div className="h-1.5 w-full bg-gradient-to-r from-[#009ee3] via-[#00b1ea] to-amber-400" />

          <div className="space-y-5 p-5 sm:p-6">
            {/* Cabecera */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <BrandLogo className="h-12 w-12 shrink-0 drop-shadow-[0_6px_14px_rgba(0,158,227,0.25)]" />
                <div>
                  <p className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#5dd0ff]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Pago Seguro · Mercado Pago
                  </p>
                  <h1 className="font-display text-lg font-extrabold text-white sm:text-xl">
                    {data.brand}
                  </h1>
                  {data.clientName && (
                    <p className="text-xs text-slate-400">
                      Hola <strong className="text-slate-200">{data.clientName}</strong>, completa
                      tu pago en línea.
                    </p>
                  )}
                </div>
              </div>
              {data.folio && (
                <span className="shrink-0 rounded-lg border border-amber-400/30 bg-amber-500/15 px-2.5 py-1 font-mono text-xs font-extrabold text-amber-300">
                  {data.folio}
                </span>
              )}
            </div>

            {/* Estado de regreso desde Mercado Pago Checkout Pro */}
            {mpReturnState && (
              <div
                className={`rounded-2xl border p-4 text-xs ${
                  mpReturnState.status === 'approved'
                    ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-100'
                    : mpReturnState.status === 'pending' || mpReturnState.status === 'in_process'
                      ? 'border-amber-400/45 bg-amber-500/15 text-amber-100'
                      : 'border-rose-400/45 bg-rose-500/15 text-rose-100'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {mpReturnState.verifying ? (
                    <Loader2 className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-amber-300" />
                  ) : mpReturnState.status === 'approved' ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                  ) : mpReturnState.status === 'pending' || mpReturnState.status === 'in_process' ? (
                    <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
                  )}
                  <div className="space-y-1">
                    <p className="text-sm font-extrabold text-white">
                      {mpReturnState.verifying
                        ? 'Verificando tu pago con Mercado Pago...'
                        : mpReturnState.status === 'approved'
                          ? '¡Pago aprobado con Mercado Pago!'
                          : mpReturnState.status === 'pending' ||
                              mpReturnState.status === 'in_process'
                            ? 'Pago pendiente de acreditación'
                            : 'El pago no se completó'}
                    </p>
                    {mpReturnState.amount > 0 && (
                      <p className="font-mono font-bold">
                        Monto: {formatMXN(mpReturnState.amount)}
                      </p>
                    )}
                    {mpReturnState.paymentId && (
                      <p className="font-mono text-[11px] opacity-90">
                        Operación Mercado Pago: #{mpReturnState.paymentId}
                      </p>
                    )}
                    <p className="opacity-90">
                      {mpReturnState.status === 'approved'
                        ? mpReturnState.synced
                          ? 'Tu pago ya quedó registrado automáticamente en tu pedido.'
                          : 'Tu pago fue recibido correctamente. Quedamos atentos por WhatsApp.'
                        : mpReturnState.status === 'pending' ||
                            mpReturnState.status === 'in_process'
                          ? 'En cuanto se acredite tu pago (OXXO / transferencia), se aplicará automáticamente a tu folio.'
                          : 'Puedes volver a intentarlo con otra tarjeta o método dentro de Mercado Pago.'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Selector de Monto */}
            {data.total > 0 && (
              <div className="space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Elige el monto a pagar (MXN)
                </p>

                {hasPartialDeposit ? (
                  <div className="rounded-2xl border border-[#009ee3]/45 bg-[#009ee3]/12 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-[#7dd3fc]">
                          Saldo pendiente por liquidar
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Total {formatMXN(data.total)} · Anticipo previo{' '}
                          {formatMXN(data.recordedDeposit)}
                        </p>
                      </div>
                      <p className="font-display text-2xl font-extrabold tabular-nums text-white">
                        {formatMXN(data.balanceDue)}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setPayMode('deposit')}
                      className={`rounded-2xl border p-3.5 text-left transition ${
                        payMode === 'deposit'
                          ? 'border-[#009ee3] bg-[#009ee3]/18 shadow-lg shadow-[#009ee3]/15'
                          : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                      }`}
                    >
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-[#7dd3fc]">
                        {data.isCustomAdvance ? 'Adelanto / Anticipo' : 'Anticipo (50%)'}
                      </span>
                      <span className="mt-1 block font-display text-lg font-extrabold tabular-nums text-white sm:text-xl">
                        {formatMXN(data.suggestedAmount)}
                      </span>
                      <span className="text-[10px] text-slate-400">Para iniciar producción</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPayMode('total')}
                      className={`rounded-2xl border p-3.5 text-left transition ${
                        payMode === 'total'
                          ? 'border-emerald-400 bg-emerald-500/15 shadow-lg shadow-emerald-500/10'
                          : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                      }`}
                    >
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                        Liquidar total (100%)
                      </span>
                      <span className="mt-1 block font-display text-lg font-extrabold tabular-nums text-white sm:text-xl">
                        {formatMXN(data.total)}
                      </span>
                      <span className="text-[10px] text-slate-400">Pago completo</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Pago Oficial con Mercado Pago Checkout Pro */}
            <div className="space-y-3 rounded-2xl border border-[#009ee3]/45 bg-gradient-to-br from-[#009ee3]/18 via-[#009ee3]/8 to-slate-950/80 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <MercadoPagoLogo className="h-7" dark />
                <span className="rounded-full border border-[#009ee3]/40 bg-[#009ee3]/20 px-2.5 py-0.5 text-[10px] font-bold text-[#9de3ff]">
                  {mpStatus.sandbox ? 'Modo Pruebas' : 'Tarjeta · OXXO · 1 exhibición'}
                </span>
              </div>

              <div className="flex justify-start">
                <MercadoPagoMethodsRow size="md" />
              </div>

              <p className="text-xs leading-relaxed text-slate-300">
                Paga en 1 exhibición con{' '}
                <strong className="text-white">
                  tarjeta de débito, crédito, dinero en cuenta u OXXO
                </strong>
                . Incluye la comisión de pasarela de Mercado Pago (3.49% + $4 + IVA).
              </p>

              {mpCalc.grossAmount > 0 && (
                <div className="space-y-1.5 rounded-xl border border-white/[0.08] bg-slate-950/75 p-3 text-xs tabular-nums">
                  <div className="flex items-center justify-between text-slate-300">
                    <span>{paymentModeLabel} (cotización)</span>
                    <span className="font-semibold text-white">{formatMXN(mpCalc.netAmount)}</span>
                  </div>
                  <div className="flex items-center justify-between text-amber-200/90">
                    <span>Comisión Mercado Pago (con IVA)</span>
                    <span className="font-semibold">+{formatMXN(mpCalc.feeAmount)}</span>
                  </div>
                  <div className="flex items-center justify-between border-t border-white/[0.08] pt-1.5 text-sm font-extrabold text-white">
                    <span>Total a pagar en Mercado Pago</span>
                    <span className="font-mono text-[#67d4ff]">{formatMXN(mpCalc.grossAmount)}</span>
                  </div>
                </div>
              )}

              {mpError && (
                <p className="rounded-xl border border-rose-500/35 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-200">
                  {mpError}
                </p>
              )}

              {mpStatus.checking ? (
                <div className="flex items-center justify-center gap-2 rounded-xl border border-[#009ee3]/30 bg-slate-950/70 py-3.5 text-xs font-semibold text-slate-300">
                  <Loader2 className="h-4 w-4 animate-spin text-[#00b1ea]" />
                  Conectando con Mercado Pago...
                </div>
              ) : mpStatus.configured && mpCalc.grossAmount > 0 ? (
                <button
                  type="button"
                  disabled={mpBusy}
                  onClick={handlePayWithMercadoPago}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#009ee3] px-4 py-3.5 text-sm font-extrabold text-white shadow-xl shadow-[#009ee3]/25 transition hover:bg-[#00b1ea] active:scale-[0.99] disabled:opacity-65"
                >
                  {mpBusy ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Abriendo Mercado Pago...
                    </>
                  ) : (
                    <>
                      <CreditCard className="h-4 w-4" />
                      Pagar {formatMXN(mpCalc.grossAmount)} con Mercado Pago
                      <ExternalLink className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              ) : (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
                  Mercado Pago está temporalmente no disponible. Contáctanos por WhatsApp para completar tu pago.
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5 text-[11px] text-slate-400">
                <SpeiLogo className="h-4.5 w-auto" dark />
                <span>Sin comisión pagando con la CLABE de tu cotización.</span>
              </div>
            </div>

            {/* Confirmación rápida por WhatsApp */}
            <div className="space-y-2 border-t border-white/[0.08] pt-3">
              <a
                href={whatsappConfirmUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-emerald-500/35 bg-emerald-500/15 px-4 py-3 text-xs font-extrabold text-emerald-300 transition hover:bg-emerald-500/25"
              >
                <MessageCircle className="h-4 w-4" />
                ¿Dudas o ya pagaste? Escribir por WhatsApp
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
