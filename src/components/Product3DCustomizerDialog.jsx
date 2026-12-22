import { useEffect, useState } from 'react'
import {
  Clock,
  Layers,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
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
import { buildWhatsAppDirectUrl, formatMXN } from '../lib/pricing'
import { createId } from '../lib/storage'

export default function Product3DCustomizerDialog({
  open,
  product,
  business,
  onClose,
  onAddToCart,
}) {
  const [quantity, setQuantity] = useState(1)
  const [subOptionId, setSubOptionId] = useState('')
  const [colorId, setColorId] = useState('negro')
  const [sizeId, setSizeId] = useState('')
  const [customText, setCustomText] = useState('')
  const [details, setDetails] = useState('')

  useEffect(() => {
    if (open && product) {
      setQuantity(1)
      setSubOptionId(product.subOptions?.[0]?.id || '')
      setColorId(product.colors?.[0]?.id || 'negro')
      setSizeId(product.sizes?.[0]?.id || '')
      setCustomText('')
      setDetails('')
    }
  }, [open, product])

  if (!product) return null

  const activeSub = product.subOptions?.find((o) => o.id === subOptionId) || product.subOptions?.[0]
  const activeColor = product.colors?.find((c) => c.id === colorId)
  const activeSize = product.sizes?.find((s) => s.id === sizeId)
  const lineTotal = (Number(product.basePrice) || 0) * Math.max(1, Number(quantity) || 1)

  const handleAdd = () => {
    const specParts = [
      activeSub ? `${product.subLabel}: ${activeSub.label}` : '',
      product.hasColors && activeColor ? `Color: ${activeColor.label}` : '',
      product.hasSizes && activeSize ? `Tamaño: ${activeSize.label}` : '',
      `Material: ${product.material}`,
    ].filter(Boolean)

    const cartItem = {
      id: createId('item'),
      itemKind: 'impresion-3d',
      tumblerId: product.id,
      tumblerName: `${product.name}${activeSub ? ` — ${activeSub.label}` : ''}`,
      tumblerImage: product.image,
      tumblerColor:
        product.hasColors && activeColor
          ? `${activeColor.label} · ${product.material}`
          : product.material,
      quantity: Math.max(1, Number(quantity) || 1),
      unitTumblerPrice: Number(product.basePrice) || 0,
      hasLaserEngraving: false,
      engravingTypeId: 'impresion-3d',
      engravingTypeLabel: `Impresión 3D (${product.material})`,
      unitEngravingPrice: 0,
      engravingText: customText.trim(),
      engravingFont: 'modern',
      engravingPosition: 'frente-centrado',
      engravingDimensions: activeSize ? activeSize.label : '',
      engravingDesignName: specParts.join(' · '),
      engravingDesignImage: '',
      proposal360Image: '',
      engravingNotes: details.trim(),
    }

    onAddToCart(cartItem)
    onClose()
  }

  const handleWhatsAppQuote = () => {
    const brand = business?.name || 'Ingeniebros 3D'
    const advisor = business?.preparedBy || 'Ing. Juan Pablo Barajas'
    const lines = [
      `Hola ${advisor} 👋`,
      '',
      `Quiero cotizar en *${brand}* el siguiente proyecto de *Impresión 3D*:`,
      `• Producto: *${product.name}* (${quantity} pza${quantity > 1 ? 's' : ''})`,
      activeSub ? `• Opción: ${activeSub.label}` : '',
      product.hasColors && activeColor ? `• Color: ${activeColor.label}` : '',
      product.hasSizes && activeSize ? `• Formato / Tamaño: ${activeSize.label}` : '',
      customText.trim() ? `• Texto / Enlace: ${customText.trim()}` : '',
      details.trim() ? `• Detalles: ${details.trim()}` : '',
      '',
      'Quedo atento a tu respuesta 🙌',
    ].filter(Boolean)

    const text = lines.join('\n')
    const url = buildWhatsAppDirectUrl(business?.phone, text)
    window.open(
      url || `https://wa.me/?text=${encodeURIComponent(text)}`,
      '_blank',
      'noopener,noreferrer',
    )
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent
        className="max-h-[92vh] max-w-4xl overflow-y-auto"
        accentClass="bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500"
        onClose={onClose}
      >
        <DialogHeader className="px-6 py-5 sm:px-7">
          <div className="flex flex-wrap items-center gap-2">
            <Badge>Impresión 3D</Badge>
            <Badge variant="secondary">
              <Layers className="h-3 w-3" />
              {product.material}
            </Badge>
            <Badge variant="secondary">
              <Clock className="h-3 w-3" />
              {product.time}
            </Badge>
          </div>
          <DialogTitle className="mt-1.5 text-xl">{product.name}</DialogTitle>
          <DialogDescription>{product.description}</DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 gap-7 p-6 sm:p-7 lg:grid-cols-12">
          {/* Izquierda: Foto + Specs */}
          <div className="space-y-4 lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-950">
              <img
                src={product.image}
                alt={product.name}
                className="h-64 w-full object-cover"
              />
            </div>

            <div className="studio-well grid grid-cols-3 gap-2 rounded-2xl p-3.5 text-center">
              {product.specs?.map((sp) => (
                <div key={sp.label}>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    {sp.label}
                  </p>
                  <p className="mt-0.5 text-xs font-bold text-slate-200">{sp.value}</p>
                </div>
              ))}
            </div>

            <div className="studio-well rounded-2xl p-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Estimado base ({quantity} pza{quantity > 1 ? 's' : ''})</span>
                <span className="font-display text-xl font-extrabold text-amber-300">
                  {formatMXN(lineTotal)}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-slate-500">
                *Precio base orientativo; el monto final se confirma según medidas y complejidad del modelo 3D.
              </p>
            </div>
          </div>

          {/* Derecha: Configuración */}
          <div className="space-y-5 lg:col-span-7">
            {/* Sub-opción */}
            {product.subOptions?.length > 0 && (
              <div className="space-y-2">
                <Label>{product.subLabel || 'Tipo de proyecto'}</Label>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {product.subOptions.map((opt) => {
                    const active = opt.id === subOptionId
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSubOptionId(opt.id)}
                        className={`rounded-xl border p-3 text-left transition ${
                          active
                            ? 'border-amber-400 bg-amber-500/15'
                            : 'border-white/10 bg-slate-950/70 hover:border-white/20'
                        }`}
                      >
                        <p className="text-xs font-extrabold text-white">{opt.label}</p>
                        <p className="mt-0.5 text-[11px] leading-snug text-slate-400">{opt.desc}</p>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Tamaños */}
            {product.hasSizes && product.sizes?.length > 0 && (
              <div className="space-y-2">
                <Label>{product.sizeLabel || 'Tamaño / Formato'}</Label>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {product.sizes.map((sz) => {
                    const active = sz.id === sizeId
                    return (
                      <button
                        key={sz.id}
                        type="button"
                        onClick={() => setSizeId(sz.id)}
                        className={`rounded-xl border p-2.5 text-left transition ${
                          active
                            ? 'border-amber-400 bg-amber-500/15'
                            : 'border-white/10 bg-slate-950/70 hover:border-white/20'
                        }`}
                      >
                        <p className="text-xs font-bold text-white">{sz.label}</p>
                        <p className="mt-0.5 text-[10px] text-slate-400">{sz.desc}</p>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Colores de filamento */}
            {product.hasColors && product.colors?.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>{product.colorLabel || 'Color de filamento'}</Label>
                  <span className="text-xs font-bold text-amber-300">{activeColor?.label}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.colors.map((c) => {
                    const active = c.id === colorId
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setColorId(c.id)}
                        title={c.label}
                        className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                          active
                            ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                            : 'border-white/10 bg-slate-950/80 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-white/25"
                          style={{
                            background:
                              c.hex === 'transparent'
                                ? 'repeating-conic-gradient(#64748b 0% 25%, #0f172a 0% 50%) 50% / 8px 8px'
                                : c.hex,
                          }}
                        />
                        <span>{c.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Cantidad + Texto/Enlace */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Cantidad</Label>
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
                    className="text-center font-mono font-bold"
                  />
                  <Button
                    variant="secondary"
                    size="icon"
                    onClick={() => setQuantity((q) => q + 1)}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label>
                  {product.category === 'nfc'
                    ? 'Enlace / Red social / Spotify a programar'
                    : 'Nombre, texto o referencia (opcional)'}
                </Label>
                <Input
                  value={customText}
                  onChange={(e) => setCustomText(e.target.value)}
                  placeholder={
                    product.category === 'nfc'
                      ? 'Ej. https://instagram.com/tunegocio'
                      : 'Ej. Nombre en relieve, escala 1:100, logo...'
                  }
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Medidas, archivo STL o detalles del proyecto</Label>
              <Textarea
                rows={3}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Cuéntanos medidas aproximadas, si ya tienes archivo STL/OBJ o si necesitas que lo modelemos..."
              />
            </div>

            <div className="flex flex-wrap gap-2.5 pt-2">
              <Button size="lg" className="flex-1" onClick={handleAdd}>
                <ShoppingBag className="h-4 w-4" />
                Agregar al Carrito
              </Button>
              <Button variant="success" size="lg" onClick={handleWhatsAppQuote}>
                <MessageCircle className="h-4 w-4" />
                Cotizar por WhatsApp
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
