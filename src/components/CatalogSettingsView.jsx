import { useEffect, useRef, useState } from 'react'
import { CheckCircle2, CreditCard, Download, RotateCcw, Save, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { checkMercadoPagoStatus, isMercadoPagoRuntimeEnabled } from '../lib/mercadoPago'
import { formatMXN } from '../lib/pricing'

export default function CatalogSettingsView({
  tumblers,
  engravingTypes,
  volumeTiers,
  business,
  onSaveSettings,
  onResetCatalog,
  onExportBackup,
  onImportBackup,
}) {
  const [localTumblers, setLocalTumblers] = useState(tumblers)
  const [localEngraving, setLocalEngraving] = useState(engravingTypes)
  const [localTiers, setLocalTiers] = useState(volumeTiers)
  const [localBusiness, setLocalBusiness] = useState(business)
  const [mpStatus, setMpStatus] = useState(() => ({
    configured: isMercadoPagoRuntimeEnabled(),
    sandbox: false,
  }))
  const importInputRef = useRef(null)

  useEffect(() => {
    let active = true
    checkMercadoPagoStatus().then((res) => {
      if (active) setMpStatus(res)
    })
    return () => {
      active = false
    }
  }, [])

  const handleTumblerChange = (id, field, value) => {
    setLocalTumblers((prev) =>
      prev.map((t) => (t.id === id ? { ...t, [field]: value } : t)),
    )
  }

  const handleEngravingChange = (id, field, value) => {
    setLocalEngraving((prev) =>
      prev.map((e) => (e.id === id ? { ...e, [field]: value } : e)),
    )
  }

  const handleTierChange = (idx, field, value) => {
    setLocalTiers((prev) =>
      prev.map((tier, index) => (index === idx ? { ...tier, [field]: value } : tier)),
    )
  }

  const handleSave = (event) => {
    event.preventDefault()
    onSaveSettings({
      tumblers: localTumblers,
      engravingTypes: localEngraving,
      volumeTiers: localTiers,
      business: localBusiness,
    })
  }

  const handleImportFile = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      onImportBackup(parsed)
    } catch {
      window.alert('El archivo seleccionado no es un respaldo JSON válido.')
    }
    if (importInputRef.current) {
      importInputRef.current.value = ''
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-7">
      {/* Catálogo de los 2 termos */}
      <section className="studio-card rounded-2xl p-6 sm:p-7">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-white">
              Catálogo de Termos (Apartado Grabado Láser)
            </h2>
            <p className="text-xs text-slate-400">
              Ajusta tus precios de venta, costo y existencia de los 2 termos que manejamos.
            </p>
          </div>
          <button
            type="button"
            onClick={onResetCatalog}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restaurar valores base
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {localTumblers.map((tumbler) => {
            const margin = (Number(tumbler.basePrice) || 0) - (Number(tumbler.cost) || 0)
            return (
              <div
                key={tumbler.id}
                className="studio-well flex flex-col gap-4 rounded-2xl p-4 sm:flex-row"
              >
                <div className="product-stage flex h-32 w-28 shrink-0 items-center justify-center rounded-xl p-2">
                  <img
                    src={tumbler.image}
                    alt={tumbler.name}
                    className="h-full w-full object-contain"
                  />
                </div>
                <div className="flex-1 space-y-3">
                  <div>
                    <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                      {tumbler.tier}
                    </span>
                    <h3 className="mt-1 text-sm font-bold text-white">{tumbler.name}</h3>
                    <p className="text-[11px] text-slate-400">{tumbler.fullName}</p>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                        Precio Venta
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={tumbler.basePrice}
                        onChange={(e) =>
                          handleTumblerChange(
                            tumbler.id,
                            'basePrice',
                            Math.max(0, Number(e.target.value) || 0),
                          )
                        }
                        className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-sm font-bold text-amber-400 focus:border-amber-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                        Costo Ref.
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={tumbler.cost}
                        onChange={(e) =>
                          handleTumblerChange(
                            tumbler.id,
                            'cost',
                            Math.max(0, Number(e.target.value) || 0),
                          )
                        }
                        className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-sm text-white focus:border-amber-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                        Stock Ref.
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={tumbler.stock}
                        onChange={(e) =>
                          handleTumblerChange(
                            tumbler.id,
                            'stock',
                            Math.max(0, Number(e.target.value) || 0),
                          )
                        }
                        className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-sm text-white focus:border-amber-500 focus:outline-none"
                      />
                    </div>
                  </div>
                  <p className="text-[11px] text-emerald-400">
                    Utilidad estimada por termo (sin grabado): {formatMXN(margin)}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Tarifas de Grabado Láser + Descuentos por volumen */}
      <div className="grid grid-cols-1 gap-7 lg:grid-cols-2">
        <section className="studio-card rounded-2xl p-6 sm:p-7">
          <h3 className="text-sm font-bold uppercase tracking-wider text-amber-400">
            Tarifas de Grabado en Láser (por pieza)
          </h3>
          <div className="mt-4 space-y-3">
            {localEngraving.map((eng) => (
              <div
                key={eng.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-white">{eng.label}</p>
                  <p className="text-xs text-slate-400">{eng.description}</p>
                </div>
                <div className="w-28 shrink-0">
                  <input
                    type="number"
                    min={0}
                    value={eng.price}
                    onChange={(e) =>
                      handleEngravingChange(
                        eng.id,
                        'price',
                        Math.max(0, Number(e.target.value) || 0),
                      )
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-right text-sm font-bold text-amber-400 focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="studio-card rounded-2xl p-6 sm:p-7">
          <h3 className="text-sm font-bold uppercase tracking-wider text-amber-400">
            Descuentos Automáticos por Mayoreo
          </h3>
          <div className="mt-4 space-y-3">
            {localTiers.map((tier, idx) => (
              <div
                key={idx}
                className="grid grid-cols-2 gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3"
              >
                <div>
                  <label className="mb-1 block text-[11px] text-slate-400">
                    Desde (piezas)
                  </label>
                  <input
                    type="number"
                    min={2}
                    value={tier.minQty}
                    onChange={(e) =>
                      handleTierChange(idx, 'minQty', Math.max(2, Number(e.target.value) || 2))
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-sm text-white focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-slate-400">Descuento (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={80}
                    value={tier.percent}
                    onChange={(e) =>
                      handleTierChange(
                        idx,
                        'percent',
                        Math.min(80, Math.max(0, Number(e.target.value) || 0)),
                      )
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-sm font-bold text-emerald-400 focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Datos del negocio para las cotizaciones */}
      <section className="studio-card rounded-2xl p-6 sm:p-7">
        <h3 className="text-sm font-bold uppercase tracking-wider text-amber-400">
          Datos del Negocio (aparecen en tus cotizaciones y PDF)
        </h3>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">
              Nombre comercial
            </label>
            <input
              type="text"
              value={localBusiness.name}
              onChange={(e) => setLocalBusiness({ ...localBusiness, name: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">
              Atención y cotización realizada por
            </label>
            <input
              type="text"
              value={localBusiness.preparedBy || ''}
              onChange={(e) => setLocalBusiness({ ...localBusiness, preparedBy: e.target.value })}
              placeholder="Ej. Ing. Juan Pablo Barajas"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">
              Teléfono / WhatsApp del negocio
            </label>
            <input
              type="text"
              value={localBusiness.phone}
              onChange={(e) => setLocalBusiness({ ...localBusiness, phone: e.target.value })}
              placeholder="Ej. 55 0000 0000"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">
              Correo de contacto
            </label>
            <input
              type="email"
              value={localBusiness.email}
              onChange={(e) => setLocalBusiness({ ...localBusiness, email: e.target.value })}
              placeholder="ventas@tuempresa.com"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">
              Dirección / Ubicación
            </label>
            <input
              type="text"
              value={localBusiness.address}
              onChange={(e) => setLocalBusiness({ ...localBusiness, address: e.target.value })}
              placeholder="Ciudad, colonia o sucursal"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-300">
              Nota al pie de la cotización
            </label>
            <textarea
              rows={2}
              value={localBusiness.footerNote}
              onChange={(e) => setLocalBusiness({ ...localBusiness, footerNote: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Datos Bancarios para cotizaciones y WhatsApp */}
        <div className="mt-5 border-t border-white/[0.08] pt-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-sky-400">
              Datos Bancarios adjuntos en Cotizaciones y WhatsApp
            </h4>
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <Switch
                id="catalog-bank-switch"
                checked={localBusiness.showBankDetailsInQuote !== false}
                onCheckedChange={(checked) =>
                  setLocalBusiness({
                    ...localBusiness,
                    showBankDetailsInQuote: checked,
                  })
                }
              />
              <label htmlFor="catalog-bank-switch" className="cursor-pointer">
                Incluir automáticamente al cotizar
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-7">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Nombre del Titular de la cuenta
                </label>
                <input
                  type="text"
                  value={localBusiness.bankHolder || ''}
                  onChange={(e) =>
                    setLocalBusiness({ ...localBusiness, bankHolder: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  CLABE Interbancaria
                </label>
                <input
                  type="text"
                  value={localBusiness.bankClabe || ''}
                  onChange={(e) =>
                    setLocalBusiness({ ...localBusiness, bankClabe: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-sm text-white focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Banco
                </label>
                <input
                  type="text"
                  value={localBusiness.bankName || ''}
                  onChange={(e) =>
                    setLocalBusiness({ ...localBusiness, bankName: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  URL pública de Ingeniebros 3D (para QR y botón “Puente Bancario” en el PDF)
                </label>
                <input
                  type="url"
                  value={localBusiness.publicUrl || ''}
                  onChange={(e) =>
                    setLocalBusiness({ ...localBusiness, publicUrl: e.target.value })
                  }
                  placeholder="Ej. https://inventa-sys.com/Ingeniebros3D (si queda vacío usa la URL actual)"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Link de cobro con tarjeta (opcional · Mercado Pago / Clip / Stripe)
                </label>
                <input
                  type="url"
                  value={localBusiness.cardPaymentUrl || ''}
                  onChange={(e) =>
                    setLocalBusiness({ ...localBusiness, cardPaymentUrl: e.target.value })
                  }
                  placeholder="https://mpago.la/... o https://pago.clip.mx/..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Etiqueta de pasarela de tarjeta
                </label>
                <input
                  type="text"
                  value={localBusiness.cardPaymentProvider || ''}
                  onChange={(e) =>
                    setLocalBusiness({ ...localBusiness, cardPaymentProvider: e.target.value })
                  }
                  placeholder="Ej. Mercado Pago / Clip"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2 flex items-center justify-between gap-2 rounded-xl border border-amber-500/25 bg-amber-500/[0.06] px-3.5 py-2.5 text-xs text-slate-200">
                <div>
                  <p className="font-bold text-amber-300">Puente Bancario (Bank Bridge) + QR en cotización</p>
                  <p className="text-[11px] text-slate-400">
                    Genera código QR escaneable y botón interactivo en el PDF para pagar por SPEI, abrir apps bancarias o pagar con tarjeta.
                  </p>
                </div>
                <Switch
                  id="catalog-bank-bridge-switch"
                  checked={localBusiness.enableBankBridge !== false}
                  onCheckedChange={(checked) =>
                    setLocalBusiness({ ...localBusiness, enableBankBridge: checked })
                  }
                />
              </div>

              <div className="sm:col-span-2 rounded-xl border border-[#009ee3]/30 bg-[#009ee3]/[0.07] p-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold text-[#67d4ff]">
                    <CreditCard className="h-4 w-4 text-[#00b1ea]" />
                    <span>Pasarela Oficial Mercado Pago Checkout Pro</span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                      mpStatus.configured
                        ? 'border border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                        : 'border border-slate-700 bg-slate-900 text-slate-400'
                    }`}
                  >
                    {mpStatus.configured ? (
                      <>
                        <CheckCircle2 className="h-3 w-3" />
                        {mpStatus.sandbox ? 'Conectado (Sandbox)' : 'Activo en Producción'}
                      </>
                    ) : (
                      'Pendiente de configurar token'
                    )}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">
                  {mpStatus.configured
                    ? 'Tus clientes pueden pagar el monto exacto (Anticipo 50% o Total 100%) con Tarjeta, MSI u OXXO desde el QR de cada cotización y el pago se registra automáticamente en Supabase.'
                    : 'Para activar cobro automático con monto exacto en cada cotización, agrega la variable secreta MP_ACCESS_TOKEN en Cloudflare Workers → Settings → Variables and Secrets.'}
                </p>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950 lg:col-span-5">
              <div className="border-b border-slate-800 bg-slate-900/90 px-3.5 py-2 text-[10px] font-bold uppercase tracking-[0.14em] text-amber-400">
                Vista previa en cotización
              </div>
              <div className="space-y-2 p-3.5 text-xs">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-slate-500">Titular</p>
                  <p className="font-bold text-white">
                    {localBusiness.bankHolder || '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-slate-500">CLABE</p>
                  <p className="font-mono font-bold tracking-wider text-amber-300">
                    {localBusiness.bankClabe || '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-slate-500">Banco</p>
                  <p className="inline-flex items-center gap-1.5 font-bold text-slate-200">
                    <span className="h-2 w-2 rounded-full bg-red-500" />
                    {localBusiness.bankName || '—'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Guardar + Respaldo JSON */}
      <div className="studio-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={onExportBackup}>
            <Download className="h-4 w-4" />
            Exportar respaldo JSON
          </Button>
          <input
            ref={importInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
          />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => importInputRef.current?.click()}
          >
            <Upload className="h-4 w-4" />
            Importar respaldo
          </Button>
        </div>

        <Button type="submit">
          <Save className="h-4 w-4" />
          Guardar catálogo y precios
        </Button>
      </div>
    </form>
  )
}
