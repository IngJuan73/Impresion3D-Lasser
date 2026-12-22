import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ImagePlus,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ENGRAVING_FONTS, getTumblerColors, isDefaultBlackColor } from '../data/catalog'
import {
  calculateItemTotals,
  formatCleanDesignName,
  formatMXN,
  getVolumeDiscountPercent,
} from '../lib/pricing'
import { createId } from '../lib/storage'
import TumblerColorPicker from './TumblerColorPicker'
import TumblerLaserPreview from './TumblerLaserPreview'

function readFileAsCompressedDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('No se pudo leer la imagen'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => resolve(String(reader.result || ''))
      img.onload = () => {
        const maxSide = 480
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
        resolve(canvas.toDataURL('image/png', 0.85))
      }
      img.src = String(reader.result || '')
    }
    reader.readAsDataURL(file)
  })
}

export default function ProductCustomizerDialog({
  open,
  tumbler,
  engravingTypes,
  volumeTiers,
  initialQuantity = 1,
  initialColor = null,
  initialProposal360 = null,
  onClose,
  onAddToCart,
  onOpen360Studio,
}) {
  const fileInputRef = useRef(null)

  const default360Type = useMemo(
    () =>
      engravingTypes.find((e) => e.id === '360-incluido') ||
      engravingTypes.find((e) => e.id === '360') ||
      engravingTypes[0],
    [engravingTypes],
  )
  const textExtraType = useMemo(
    () => engravingTypes.find((e) => e.id === 'texto') || engravingTypes[1] || default360Type,
    [engravingTypes, default360Type],
  )

  const [quantity, setQuantity] = useState(initialQuantity)
  const [selectedColor, setSelectedColor] = useState(() => getTumblerColors(tumbler)[0])
  const [hasLaserEngraving, setHasLaserEngraving] = useState(true)
  const [addPersonalizedText, setAddPersonalizedText] = useState(false)
  const [engravingText, setEngravingText] = useState('')
  const [engravingFont, setEngravingFont] = useState('bold')
  const [engravingDesignName, setEngravingDesignName] = useState('')
  const [engravingDesignImage, setEngravingDesignImage] = useState('')
  const [proposal360Image, setProposal360Image] = useState('')
  const [engravingNotes, setEngravingNotes] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (open && tumbler) {
      const palette = getTumblerColors(tumbler)
      const fromProposal = initialProposal360?.tumblerColorName
        ? {
            id: initialProposal360.tumblerColorId || 'custom',
            name: initialProposal360.tumblerColorName,
            hex: initialProposal360.tumblerColorHex || '#181a1f',
          }
        : null
      setSelectedColor(fromProposal || initialColor || palette[0])
      setQuantity(initialQuantity || 1)
      setHasLaserEngraving(true)
      setAddPersonalizedText(false)
      setEngravingText('')
      setEngravingFont('bold')
      setEngravingDesignName(initialProposal360?.designName || '')
      setEngravingDesignImage(initialProposal360?.sourceDesignImage || '')
      setProposal360Image(initialProposal360?.proposal360Image || '')
      setEngravingNotes('')
      setError('')
    }
  }, [open, tumbler, initialQuantity, initialColor, initialProposal360])

  if (!tumbler) return null

  const activeEngravingType = addPersonalizedText ? textExtraType : default360Type
  const extraPrice = hasLaserEngraving
    ? addPersonalizedText
      ? Number(textExtraType?.price ?? 20)
      : Number(default360Type?.price ?? 0)
    : 0

  const calc = calculateItemTotals({
    quantity,
    unitTumblerPrice: tumbler.basePrice,
    hasLaserEngraving,
    unitEngravingPrice: extraPrice,
  })
  const volumeDiscountPct = getVolumeDiscountPercent(quantity, volumeTiers)
  const discountedTotal = calc.lineSubtotal * (1 - volumeDiscountPct / 100)

  const handleUploadFile = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      const dataUrl = await readFileAsCompressedDataUrl(file)
      setEngravingDesignImage(dataUrl)
      if (!engravingDesignName) {
        setEngravingDesignName(formatCleanDesignName(file.name))
      }
    } catch {
      setError('No se pudo cargar la imagen del diseño.')
    }
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleAdd = () => {
    setError('')
    if (hasLaserEngraving && addPersonalizedText && !engravingText.trim()) {
      setError('Escribe el nombre o texto que quieres grabar en tu termo.')
      return
    }

    const chosenColorName = selectedColor?.name || tumbler.color
    const chosenColorHex = selectedColor?.hex || '#181a1f'
    const chosenColorId = selectedColor?.id || 'negro'

    const cartItem = {
      id: createId('item'),
      tumblerId: tumbler.id,
      tumblerName: tumbler.name,
      tumblerImage: !isDefaultBlackColor(chosenColorHex)
        ? tumbler.studioImage || tumbler.image
        : tumbler.image,
      tumblerColor: chosenColorName,
      tumblerColorId: chosenColorId,
      tumblerColorHex: chosenColorHex,
      quantity: Math.max(1, Number(quantity) || 1),
      unitTumblerPrice: Number(tumbler.basePrice) || 0,
      hasLaserEngraving,
      engravingTypeId: hasLaserEngraving ? activeEngravingType?.id || '360-incluido' : '',
      engravingTypeLabel: hasLaserEngraving
        ? activeEngravingType?.label || 'Grabado 360° Envolvente'
        : '',
      unitEngravingPrice: extraPrice,
      engravingText: hasLaserEngraving && addPersonalizedText ? engravingText.trim() : '',
      engravingFont,
      engravingPosition: hasLaserEngraving ? 'envolvente-360' : 'frente-centrado',
      engravingDimensions: hasLaserEngraving ? '360° completo' : '',
      engravingDesignName: hasLaserEngraving
        ? formatCleanDesignName(engravingDesignName) || (proposal360Image ? 'Diseño 360° personalizado' : '')
        : '',
      engravingDesignImage: hasLaserEngraving ? engravingDesignImage : '',
      proposal360Image: hasLaserEngraving ? proposal360Image : '',
      engravingNotes: hasLaserEngraving ? engravingNotes.trim() : '',
    }

    onAddToCart(cartItem)
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent
        className="max-h-[92vh] max-w-5xl overflow-y-auto"
        accentClass="bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500"
        onClose={onClose}
      >
        <DialogHeader className="px-6 py-5 sm:px-7">
          <div className="flex flex-wrap items-center gap-2">
            <Badge>{tumbler.tier}</Badge>
            <Badge variant="secondary">{tumbler.capacity}</Badge>
          </div>
          <DialogTitle className="mt-1.5 text-xl">Personaliza tu {tumbler.name}</DialogTitle>
          <DialogDescription>
            Color seleccionado: {selectedColor?.name || tumbler.color} · Grabado láser permanente sobre acero inoxidable color plata.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 gap-8 p-6 sm:p-7 lg:grid-cols-12">
          {/* Izquierda: Configuración del cliente */}
          <div className="space-y-5 lg:col-span-7">
            {error && (
              <div className="rounded-xl border border-rose-500/35 bg-rose-500/12 px-3.5 py-2.5 text-xs font-semibold text-rose-200">
                {error}
              </div>
            )}

            {/* Cantidad + Mayoreo */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>1. ¿Cuántos termos necesitas?</Label>
                {volumeDiscountPct > 0 && (
                  <Badge variant="success">Mayoreo -{volumeDiscountPct}% aplicado</Badge>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="secondary"
                    size="icon"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  >
                    <Minus className="h-4 w-4" />
                  </Button>
                  <Input
                    type="number"
                    min={1}
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                    className="w-20 text-center font-mono font-bold"
                  />
                  <Button
                    variant="secondary"
                    size="icon"
                    onClick={() => setQuantity((q) => q + 1)}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[1, 6, 12, 24].map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setQuantity(q)}
                      className={`rounded-xl border px-2.5 py-1.5 text-xs font-bold transition ${
                        quantity === q
                          ? 'border-amber-400 bg-amber-500 text-slate-950'
                          : 'border-white/10 bg-slate-900 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {q} pza{q > 1 ? 's' : ''}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Selector de color del termo */}
            <div className="studio-well rounded-2xl p-4">
              <TumblerColorPicker
                tumbler={tumbler}
                selectedColorId={selectedColor?.id}
                selectedColorName={selectedColor?.name}
                selectedColorHex={selectedColor?.hex}
                onSelectColor={(color) => {
                  setSelectedColor(color)
                  if (proposal360Image) setProposal360Image('')
                }}
                label="2. Elige el color de tu termo"
              />
            </div>

            {/* Opción de Grabado Láser */}
            <div className="space-y-2">
              <Label>3. Elige tu tipo de acabado</Label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => {
                    setHasLaserEngraving(true)
                    setAddPersonalizedText(false)
                  }}
                  className={`rounded-xl border p-3 text-left transition ${
                    hasLaserEngraving && !addPersonalizedText
                      ? 'border-amber-400 bg-amber-500/15'
                      : 'border-white/10 bg-slate-950/70 hover:border-white/20'
                  }`}
                >
                  <p className="text-xs font-extrabold text-white">Grabado 360°</p>
                  <p className="mt-0.5 text-[11px] font-bold text-emerald-400">Incluido ($0 extra)</p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setHasLaserEngraving(true)
                    setAddPersonalizedText(true)
                  }}
                  className={`rounded-xl border p-3 text-left transition ${
                    hasLaserEngraving && addPersonalizedText
                      ? 'border-amber-400 bg-amber-500/15'
                      : 'border-white/10 bg-slate-950/70 hover:border-white/20'
                  }`}
                >
                  <p className="text-xs font-extrabold text-white">360° + Nombre</p>
                  <p className="mt-0.5 text-[11px] font-bold text-amber-300">
                    +{formatMXN(textExtraType?.price ?? 20)} c/u
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setHasLaserEngraving(false)
                    setAddPersonalizedText(false)
                  }}
                  className={`rounded-xl border p-3 text-left transition ${
                    !hasLaserEngraving
                      ? 'border-slate-400 bg-slate-800/80'
                      : 'border-white/10 bg-slate-950/70 hover:border-white/20'
                  }`}
                >
                  <p className="text-xs font-extrabold text-white">Termo liso</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">Sin grabado láser</p>
                </button>
              </div>
            </div>

            {hasLaserEngraving && (
              <div className="studio-well space-y-3.5 rounded-2xl border-l-2 border-l-amber-400 p-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Temática o nombre del diseño</Label>
                    <Input
                      value={engravingDesignName}
                      onChange={(e) => setEngravingDesignName(e.target.value)}
                      placeholder="Ej. Harry Potter, Logo empresa, Floral..."
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>Sube tu imagen / logo (opcional)</Label>
                    <div className="flex items-center gap-2">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleUploadFile}
                        className="hidden"
                      />
                      <Button
                        variant="amberSoft"
                        size="sm"
                        className="h-10 flex-1 border-dashed"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <ImagePlus className="h-4 w-4" />
                        {engravingDesignImage ? 'Cambiar imagen' : 'Subir imagen'}
                      </Button>
                      {engravingDesignImage && (
                        <Button
                          variant="destructive"
                          size="icon"
                          onClick={() => setEngravingDesignImage('')}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </div>

                {addPersonalizedText && (
                  <div className="space-y-3 border-t border-white/[0.08] pt-3">
                    <div className="space-y-1.5">
                      <Label>Texto o nombre a grabar (+{formatMXN(textExtraType?.price ?? 20)}) *</Label>
                      <Input
                        value={engravingText}
                        onChange={(e) => setEngravingText(e.target.value)}
                        placeholder="Ej. Abril, Ing. Juan Pablo, Feliz Cumpleaños..."
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label>Tipografía</Label>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {ENGRAVING_FONTS.map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => setEngravingFont(f.id)}
                            className={`rounded-xl border px-2 py-2 text-center transition ${
                              engravingFont === f.id
                                ? 'border-amber-400 bg-amber-500/15'
                                : 'border-white/10 bg-slate-950/70 hover:border-white/20'
                            }`}
                          >
                            <p className={`${f.className} truncate text-xs font-semibold text-white`}>
                              {engravingText.trim() || f.sample}
                            </p>
                            <p className="mt-0.5 text-[10px] text-slate-400">{f.label}</p>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label>Indicaciones adicionales (opcional)</Label>
                  <Textarea
                    rows={2}
                    value={engravingNotes}
                    onChange={(e) => setEngravingNotes(e.target.value)}
                    placeholder="Algún detalle especial sobre la ubicación del diseño o el texto..."
                  />
                </div>

                {onOpen360Studio && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-slate-950/70 px-3 py-2.5">
                    <span className="text-[11px] text-slate-300">
                      ¿Quieres ver cómo queda envuelto en 4 vistas 360°?
                    </span>
                    <Button
                      variant="amberSoft"
                      size="xs"
                      onClick={() =>
                        onOpen360Studio({
                          tumblerId: tumbler.id,
                          colorId: selectedColor?.id,
                          colorName: selectedColor?.name,
                          colorHex: selectedColor?.hex,
                          designImage: engravingDesignImage,
                          designName: engravingDesignName,
                        })
                      }
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Probar en Estudio 360°
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Derecha: Vista previa en acero plata + Resumen y CTA */}
          <div className="flex flex-col justify-between gap-4 lg:col-span-5">
            <div className="space-y-3">
              <TumblerLaserPreview
                tumbler={tumbler}
                tumblerColorName={selectedColor?.name || tumbler.color}
                tumblerColorHex={selectedColor?.hex || '#181a1f'}
                hasLaserEngraving={hasLaserEngraving}
                engravingText={addPersonalizedText ? engravingText : ''}
                engravingFont={engravingFont}
                engravingPosition="frente-centrado"
                engravingDesignImage={engravingDesignImage}
                engravingDesignName={engravingDesignName}
                engravingTypeLabel={
                  hasLaserEngraving
                    ? addPersonalizedText
                      ? 'Grabado 360° + Nombre'
                      : 'Grabado 360° incluido'
                    : ''
                }
              />

              {proposal360Image && (
                <div className="overflow-hidden rounded-xl border border-amber-400/30 bg-[#ddd7cf]">
                  <img
                    src={proposal360Image}
                    alt="Propuesta 360° adjunta"
                    className="block h-auto w-full"
                  />
                </div>
              )}
            </div>

            <div className="studio-well space-y-3 rounded-2xl p-4">
              <div className="space-y-1 text-xs tabular-nums">
                <div className="flex justify-between text-slate-400">
                  <span>
                    {hasLaserEngraving ? 'Termo grabado 360°' : 'Termo liso'} ({quantity} pza
                    {quantity > 1 ? 's' : ''})
                  </span>
                  <span className="font-semibold text-white">{formatMXN(calc.tumblersSubtotal)}</span>
                </div>
                {calc.engravingSubtotal > 0 && (
                  <div className="flex justify-between text-slate-400">
                    <span>Extra texto grabado</span>
                    <span className="font-semibold text-white">{formatMXN(calc.engravingSubtotal)}</span>
                  </div>
                )}
                {volumeDiscountPct > 0 && (
                  <div className="flex justify-between font-semibold text-emerald-400">
                    <span>Descuento mayoreo ({volumeDiscountPct}%)</span>
                    <span>-{formatMXN(calc.lineSubtotal - discountedTotal)}</span>
                  </div>
                )}
                <div className="flex items-center justify-between border-t border-white/[0.08] pt-2">
                  <span className="text-sm font-bold text-white">Total estimado</span>
                  <span className="font-display text-xl font-extrabold text-amber-300">
                    {formatMXN(discountedTotal)}
                  </span>
                </div>
              </div>

              <Button size="lg" className="w-full" onClick={handleAdd}>
                <ShoppingBag className="h-4 w-4" />
                Agregar al Carrito
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
