import { useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  Landmark,
  Loader2,
  MessageCircle,
  ShieldCheck,
  Smartphone,
} from 'lucide-react'
import BrandLogo from './BrandLogo'
import { MEXICAN_BANKS, parseBankBridgeParams } from '../lib/bankBridge'
import { copyTextToClipboard } from '../lib/clipboard'
import {
  checkMercadoPagoStatus,
  createMercadoPagoCheckout,
  isMercadoPagoRuntimeEnabled,
  verifyMercadoPagoPayment,
} from '../lib/mercadoPago'
import { buildWhatsAppDirectUrl, formatMXN } from '../lib/pricing'

/**
 * Puente Bancario (Bank Bridge) de Ingeniebros 3D.
 * Se abre al escanear el QR o tocar el botón de pago dentro de la cotización PDF / WhatsApp.
 * Permite elegir Anticipo o Total, copiar CLABE/Monto/Folio con 1 toque, abrir su banco MX,
 * pagar con tarjeta (si hay link configurado) y enviar el comprobante por WhatsApp.
 */
export default function BankBridgeLanding({ params }) {
  const data = useMemo(() => parseBankBridgeParams(params), [params])
  const hasPartialDeposit = data.recordedDeposit > 0 && data.balanceDue > 0
  const [payMode, setPayMode] = useState(hasPartialDeposit ? 'balance' : 'deposit') // 'deposit' | 'total' | 'balance'
  const [copiedKey, setCopiedKey] = useState('') // 'clabe' | 'amount' | 'folio' | 'all'
  const [bankNotice, setBankNotice] = useState('')
  const [mpStatus, setMpStatus] = useState(() => ({
    configured: isMercadoPagoRuntimeEnabled(),
    sandbox: false,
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

  const paymentModeLabel = useMemo(() => {
    if (hasPartialDeposit) return 'Saldo pendiente'
    if (payMode === 'total') return 'Liquidación total (100%)'
    return 'Anticipo'
  }, [hasPartialDeposit, payMode])

  useEffect(() => {
    document.title = data.folio
      ? `Pagar ${data.folio} · ${data.brand}`
      : `Puente Bancario · ${data.brand}`
  }, [data.folio, data.brand])

  useEffect(() => {
    let active = true
    checkMercadoPagoStatus().then((res) => {
      if (active) setMpStatus(res)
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
    if (!(activeAmount > 0)) return
    setMpBusy(true)
    setMpError('')
    try {
      const res = await createMercadoPagoCheckout({
        folio: data.folio,
        brand: data.brand,
        amount: activeAmount,
        paymentType: paymentModeLabel,
        clientName: data.clientName,
        returnUrl: window.location.href,
      })
      window.location.href = res.checkoutUrl
    } catch (err) {
      setMpError(err?.message || 'No se pudo abrir Mercado Pago. Intenta de nuevo o usa SPEI.')
      setMpBusy(false)
    }
  }

  const flashCopied = (key) => {
    setCopiedKey(key)
    window.clearTimeout(window.__bankBridgeCopyTimer)
    window.__bankBridgeCopyTimer = window.setTimeout(() => setCopiedKey(''), 2600)
  }

  const handleCopyClabe = async () => {
    if (!data.clabe) return
    const ok = await copyTextToClipboard(data.clabe)
    if (ok) flashCopied('clabe')
  }

  const handleCopyAmount = async () => {
    if (!(activeAmount > 0)) return
    const clean = activeAmount.toFixed(2)
    const ok = await copyTextToClipboard(clean)
    if (ok) flashCopied('amount')
  }

  const handleCopyFolio = async () => {
    if (!data.folio) return
    const ok = await copyTextToClipboard(data.folio)
    if (ok) flashCopied('folio')
  }

  const handleCopyAllSpei = async () => {
    const lines = [
      `Transferencia SPEI — ${data.brand}`,
      `Titular: ${data.titular}`,
      `Banco: ${data.banco}`,
      `CLABE: ${data.clabe}`,
      ...(activeAmount > 0 ? [`Monto (${paymentModeLabel}): ${formatMXN(activeAmount)}`] : []),
      ...(data.folio ? [`Concepto / Referencia: ${data.folio}`] : []),
    ].join('\n')
    const ok = await copyTextToClipboard(lines)
    if (ok) flashCopied('all')
  }

  const handleOpenBank = async (bank) => {
    if (data.clabe) {
      await copyTextToClipboard(data.clabe)
      flashCopied('clabe')
    }
    setBankNotice(
      `CLABE copiada para ${bank.name}. Al abrir tu app pega la CLABE${
        activeAmount > 0 ? `, ingresa ${formatMXN(activeAmount)}` : ''
      }${data.folio ? ` y coloca el concepto ${data.folio}` : ''}.`,
    )
    window.open(bank.url, '_blank', 'noopener,noreferrer')
  }

  const whatsappReceiptUrl = useMemo(() => {
    const greeting = data.clientName ? `Hola *${data.brand}*, soy ${data.clientName} 👋` : `Hola *${data.brand}* 👋`
    const message = [
      greeting,
      '',
      `Acabo de realizar mi pago (${paymentModeLabel})${
        activeAmount > 0 ? ` por *${formatMXN(activeAmount)}*` : ''
      }${data.folio ? ` correspondiente al folio *${data.folio}*` : ''}.`,
      'Adjunto mi comprobante de pago:',
    ].join('\n')

    if (data.businessPhone) {
      return buildWhatsAppDirectUrl(data.businessPhone, message)
    }
    return `https://wa.me/?text=${encodeURIComponent(message)}`
  }, [data.brand, data.clientName, data.folio, data.businessPhone, paymentModeLabel, activeAmount])

  return (
    <div className="safe-pt safe-pb min-h-screen px-4 py-6 text-slate-100">
      <div className="mx-auto w-full max-w-lg space-y-4">
        {/* Tarjeta principal */}
        <div className="studio-card animate-fade-up overflow-hidden rounded-3xl">
          <div className="h-1.5 w-full bg-gradient-to-r from-amber-400 via-amber-500 to-emerald-400" />

          <div className="space-y-5 p-5 sm:p-6">
            {/* Cabecera */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <BrandLogo className="h-12 w-12 shrink-0 drop-shadow-[0_6px_14px_rgba(245,158,11,0.25)]" />
                <div>
                  <p className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.18em] text-amber-400">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Puente Bancario · Pago Rápido
                  </p>
                  <h1 className="font-display text-lg font-extrabold text-white sm:text-xl">
                    {data.brand}
                  </h1>
                  {data.clientName && (
                    <p className="text-xs text-slate-400">
                      Hola <strong className="text-slate-200">{data.clientName}</strong>, elige cómo
                      pagar tu cotización.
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
                            : 'El pago con Mercado Pago no se completó'}
                    </p>
                    {mpReturnState.amount > 0 && (
                      <p className="font-mono font-bold">
                        Monto: {formatMXN(mpReturnState.amount)}
                      </p>
                    )}
                    {mpReturnState.paymentId && (
                      <p className="font-mono text-[11px] opacity-90">
                        ID de operación Mercado Pago: #{mpReturnState.paymentId}
                      </p>
                    )}
                    <p className="opacity-90">
                      {mpReturnState.status === 'approved'
                        ? mpReturnState.synced
                          ? 'Tu anticipo ya quedó registrado automáticamente en tu pedido.'
                          : 'Tu pago fue recibido correctamente. Puedes enviarnos confirmación rápida por WhatsApp abajo.'
                        : mpReturnState.status === 'pending' ||
                            mpReturnState.status === 'in_process'
                          ? 'En cuanto se acredite tu pago (OXXO / transferencia), se aplicará automáticamente a tu folio.'
                          : 'Puedes volver a intentarlo con otra tarjeta o usar transferencia SPEI sin comisión.'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* 1. Selector de Monto */}
            {data.total > 0 && (
              <div className="space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  1. Monto a pagar (MXN)
                </p>

                {hasPartialDeposit ? (
                  <div className="rounded-2xl border border-amber-400/40 bg-amber-500/12 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-amber-300">Saldo pendiente por liquidar</p>
                        <p className="text-[11px] text-slate-400">
                          Total {formatMXN(data.total)} · Anticipo previo {formatMXN(data.recordedDeposit)}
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
                          ? 'border-amber-400 bg-amber-500/15 shadow-lg shadow-amber-500/10'
                          : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                      }`}
                    >
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-amber-300">
                        Anticipo sugerido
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

                <button
                  type="button"
                  onClick={handleCopyAmount}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/90 px-3 py-2 text-xs font-bold text-slate-200 transition hover:border-amber-400/50 hover:text-amber-200"
                >
                  {copiedKey === 'amount' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      Monto copiado ({activeAmount.toFixed(2)})
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-amber-400" />
                      Copiar monto exacto: {formatMXN(activeAmount)}
                    </>
                  )}
                </button>
              </div>
            )}

            {/* Pago Dinámico Oficial con Mercado Pago Checkout Pro */}
            {mpStatus.configured && activeAmount > 0 && (
              <div className="space-y-3 rounded-2xl border border-[#009ee3]/45 bg-gradient-to-br from-[#009ee3]/18 via-[#009ee3]/8 to-slate-950/80 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#5dd0ff]">
                    <CreditCard className="h-4 w-4 text-[#00b1ea]" />
                    <span>Pago en Línea · Mercado Pago</span>
                  </div>
                  <span className="rounded-full border border-[#009ee3]/40 bg-[#009ee3]/20 px-2.5 py-0.5 text-[10px] font-bold text-[#9de3ff]">
                    {mpStatus.sandbox ? 'Modo Pruebas' : 'Tarjeta · MSI · OXXO'}
                  </span>
                </div>

                <p className="text-xs text-slate-300">
                  Paga con <strong className="text-white">tarjeta de débito, crédito, meses sin intereses o OXXO</strong> con confirmación automática en tu folio{' '}
                  {data.folio ? <strong className="font-mono text-white">{data.folio}</strong> : ''}.
                </p>

                {mpError && (
                  <p className="rounded-xl border border-rose-500/35 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-200">
                    {mpError}
                  </p>
                )}

                <button
                  type="button"
                  disabled={mpBusy}
                  onClick={handlePayWithMercadoPago}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#009ee3] px-4 py-3.5 text-sm font-extrabold text-white shadow-xl shadow-[#009ee3]/25 transition hover:bg-[#00b1ea] disabled:opacity-65"
                >
                  {mpBusy ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Abriendo Mercado Pago...
                    </>
                  ) : (
                    <>
                      <CreditCard className="h-4 w-4" />
                      Pagar {formatMXN(activeAmount)} con Mercado Pago
                      <ExternalLink className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              </div>
            )}

            {/* 2. Transferencia SPEI (0% comisión) */}
            {data.clabe && (
              <div className="studio-well space-y-3.5 rounded-2xl p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
                    <Landmark className="h-4 w-4 text-amber-400" />
                    <span>2. Transferencia SPEI</span>
                  </div>
                  <span className="rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                    0% comisión · Inmediato
                  </span>
                </div>

                <div className="space-y-1">
                  <p className="text-[11px] text-slate-400">CLABE Interbancaria (18 dígitos)</p>
                  <button
                    type="button"
                    onClick={handleCopyClabe}
                    className="group flex w-full items-center justify-between gap-2 rounded-xl border border-amber-400/35 bg-slate-950 px-3.5 py-3 text-left transition hover:border-amber-400"
                  >
                    <span className="select-all font-mono text-base font-extrabold tracking-wider text-amber-300 sm:text-lg">
                      {data.clabe}
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1 text-[11px] font-extrabold text-slate-950">
                      {copiedKey === 'clabe' ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          Copiada
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copiar
                        </>
                      )}
                    </span>
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
                  <div className="rounded-xl border border-white/[0.06] bg-slate-900/70 px-3 py-2">
                    <p className="text-[10px] uppercase tracking-wider text-slate-400">Titular</p>
                    <p className="mt-0.5 font-bold text-white">{data.titular}</p>
                  </div>
                  <div className="rounded-xl border border-white/[0.06] bg-slate-900/70 px-3 py-2">
                    <p className="text-[10px] uppercase tracking-wider text-slate-400">Banco destino</p>
                    <p className="mt-0.5 inline-flex items-center gap-1.5 font-bold text-white">
                      <span className="h-2 w-2 rounded-full bg-red-500" />
                      {data.banco}
                    </p>
                  </div>
                </div>

                {data.folio && (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-slate-900/70 px-3 py-2 text-xs">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-slate-400">
                        Concepto / Referencia
                      </p>
                      <p className="font-mono text-sm font-extrabold text-white">{data.folio}</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyFolio}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-[11px] font-bold text-slate-200 hover:border-amber-400/50"
                    >
                      {copiedKey === 'folio' ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-400" />
                          Copiado
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Copiar
                        </>
                      )}
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleCopyAllSpei}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-[11px] font-bold text-slate-300 transition hover:bg-white/[0.08] hover:text-white"
                >
                  {copiedKey === 'all' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ¡Todos los datos SPEI copiados!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copiar resumen completo SPEI
                    </>
                  )}
                </button>
              </div>
            )}

            {/* 3. Accesos Directos a Bancos MX (Bank Bridge) */}
            {data.clabe && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-300">
                    <Smartphone className="h-3.5 w-3.5 text-amber-400" />
                    3. Abrir mi banco (copia CLABE automático)
                  </p>
                </div>

                {bankNotice && (
                  <div className="flex items-start gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/12 px-3 py-2.5 text-xs font-semibold text-emerald-200">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    <span>{bankNotice}</span>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-2">
                  {MEXICAN_BANKS.map((bank) => (
                    <button
                      key={bank.id}
                      type="button"
                      onClick={() => handleOpenBank(bank)}
                      className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-center transition hover:brightness-110 active:scale-[0.98] ${bank.badgeBg}`}
                    >
                      <span className="inline-flex items-center gap-1 text-xs font-extrabold">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: bank.dotColor }}
                        />
                        {bank.name}
                      </span>
                      <span className="truncate text-[10px] opacity-80">{bank.subtitle}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 4. Pago con Tarjeta / Link manual (cuando no se usa Checkout Pro automático) */}
            {!mpStatus.configured && data.cardPaymentUrl && (
              <div className="space-y-2.5 rounded-2xl border border-sky-400/30 bg-sky-500/[0.08] p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-300">
                  <CreditCard className="h-4 w-4 text-sky-400" />
                  <span>¿Prefieres Tarjeta de Débito o Crédito?</span>
                </div>
                <p className="text-xs text-slate-300">
                  Paga de forma segura con tarjeta en nuestra pasarela oficial (
                  <strong className="text-white">{data.cardPaymentProvider}</strong>).
                </p>
                <a
                  href={data.cardPaymentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-sky-500/20 transition hover:bg-sky-400"
                >
                  <CreditCard className="h-4 w-4" />
                  Pagar con {data.cardPaymentProvider}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            )}

            {/* 5. Enviar comprobante por WhatsApp */}
            <div className="space-y-2 border-t border-white/[0.08] pt-4">
              <a
                href={whatsappReceiptUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 py-3.5 text-sm font-extrabold text-slate-950 shadow-xl shadow-emerald-500/25 transition hover:bg-emerald-400"
              >
                <MessageCircle className="h-5 w-5" />
                Ya pagué · Enviar comprobante por WhatsApp
              </a>
              <p className="text-center text-[11px] text-slate-400">
                Al enviar tu comprobante confirmamos tu folio{' '}
                {data.folio ? <strong className="font-mono text-slate-200">{data.folio}</strong> : ''}{' '}
                e iniciamos producción de inmediato.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
