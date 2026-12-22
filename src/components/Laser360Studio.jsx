import { useEffect, useMemo, useRef, useState } from 'react'
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  FileCode2,
  FilePlus2,
  ImagePlus,
  RefreshCw,
  RotateCcw,
  Sliders,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import {
  DEFAULT_360_CONFIG,
  LASER_PROCESS_MODES,
  VIEWS_360,
  detectLightBackground,
  render360ProposalSheet,
  renderLaserReadyFile,
} from '../lib/render360Mockup'
import { formatCleanDesignName } from '../lib/pricing'
import { getTumblerColors } from '../data/catalog'
import TumblerColorPicker from './TumblerColorPicker'

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('No se pudo leer el archivo'))
    reader.onload = () => resolve(String(reader.result || ''))
    reader.readAsDataURL(file)
  })
}

/**
 * Genera una tira panorámica 360° de muestra estilo grabado láser (4 escenas diferenciadas)
 * para probar el efecto cilíndrico 360° inmediatamente sin tener que subir un archivo primero.
 */
function createSample360ArtworkDataUrl() {
  const w = 1440
  const h = 520
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')

  ctx.fillStyle = '#050505'
  ctx.fillRect(0, 0, w, h)

  // Cenefas superior e inferior tipo grabado ornamental
  ctx.strokeStyle = '#e5e7eb'
  ctx.fillStyle = '#e5e7eb'
  ctx.lineWidth = 3
  ctx.strokeRect(0, 14, w, 24)
  ctx.strokeRect(0, h - 38, w, 24)
  for (let x = 12; x < w; x += 28) {
    ctx.beginPath()
    ctx.moveTo(x, 14)
    ctx.lineTo(x + 14, 38)
    ctx.moveTo(x + 14, 14)
    ctx.lineTo(x, 38)
    ctx.stroke()

    ctx.beginPath()
    ctx.arc(x + 7, h - 26, 6, 0, Math.PI * 2)
    ctx.stroke()
  }

  // Cara 1 (0° - FRENTE): Geometría prisma y constelación
  const cx1 = 180
  const cy = h / 2
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.arc(cx1, cy, 130, 0, Math.PI * 2)
  ctx.stroke()
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.arc(cx1, cy, 102, 0, Math.PI * 2)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(cx1, cy - 88)
  ctx.lineTo(cx1 + 88, cy + 68)
  ctx.lineTo(cx1 - 88, cy + 68)
  ctx.closePath()
  ctx.stroke()
  // Rayos
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath()
    ctx.moveTo(cx1 + 45, cy - 8 + i * 5)
    ctx.lineTo(cx1 + 165, cy - 40 + i * 24)
    ctx.stroke()
  }

  // Cara 2 (90° - IZQUIERDA): Montañas y luna grabadas
  const cx2 = 540
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(cx2 + 55, cy - 85, 36, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#050505'
  ctx.beginPath()
  ctx.arc(cx2 + 68, cy - 92, 30, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#e5e7eb'
  ctx.beginPath()
  ctx.moveTo(cx2 - 150, cy + 120)
  ctx.lineTo(cx2 - 60, cy - 55)
  ctx.lineTo(cx2 + 10, cy + 40)
  ctx.lineTo(cx2 + 80, cy - 35)
  ctx.lineTo(cx2 + 155, cy + 120)
  ctx.closePath()
  ctx.stroke()
  for (let y = cy + 135; y <= cy + 170; y += 10) {
    ctx.beginPath()
    ctx.moveTo(cx2 - 140, y)
    ctx.lineTo(cx2 + 140, y)
    ctx.stroke()
  }

  // Cara 3 (180° - REVERSO): Brújula náutica detallada
  const cx3 = 900
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(cx3, cy, 120, 0, Math.PI * 2)
  ctx.stroke()
  for (let a = 0; a < 8; a++) {
    const rad = (a * Math.PI) / 4
    const len = a % 2 === 0 ? 115 : 70
    ctx.beginPath()
    ctx.moveTo(cx3, cy)
    ctx.lineTo(cx3 + Math.cos(rad) * len, cy + Math.sin(rad) * len)
    ctx.stroke()
  }
  ctx.font = '700 30px Inter, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('N', cx3, cy - 130)
  ctx.fillText('S', cx3, cy + 152)

  // Cara 4 (270° - DERECHA): Emblema hexagonal y líneas de pulso
  const cx4 = 1260
  ctx.lineWidth = 4
  ctx.beginPath()
  for (let i = 0; i < 6; i++) {
    const rad = (Math.PI / 3) * i - Math.PI / 6
    const px = cx4 + Math.cos(rad) * 105
    const py = cy + Math.sin(rad) * 105
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
  ctx.stroke()
  ctx.font = '700 34px Oswald, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('360° LÁSER', cx4, cy + 10)
  ctx.font = '600 18px Inter, sans-serif'
  ctx.fillText('PROPUESTA VISUAL', cx4, cy + 44)

  // Estrellas repartidas en el fondo
  for (let i = 0; i < 70; i++) {
    const sx = ((i * 197) % (w - 40)) + 20
    const sy = ((i * 89) % (h - 110)) + 55
    ctx.fillRect(sx, sy, 2.5, 2.5)
  }

  return c.toDataURL('image/png')
}

export default function Laser360Studio({
  tumblers,
  initialTumblerId,
  initialColorId = '',
  initialColorName = '',
  initialColorHex = '',
  initialDesignImage = '',
  initialDesignName = '',
  clientName = '',
  folio = '',
  mode = 'page', // 'page' | 'modal'
  onAttachProposal,
  onCreateOrderWithProposal,
  onClose,
}) {
  const canvasRef = useRef(null)
  const panoInputRef = useRef(null)

  const [tumblerId, setTumblerId] = useState(initialTumblerId || tumblers[0]?.id || '')
  const [config, setConfig] = useState(() => {
    const startTumbler = tumblers.find((t) => t.id === (initialTumblerId || tumblers[0]?.id)) || tumblers[0]
    const defaultCol = getTumblerColors(startTumbler)[0]
    return {
      ...DEFAULT_360_CONFIG,
      tumblerColorId: initialColorId || defaultCol?.id || 'negro',
      tumblerColorName: initialColorName || defaultCol?.name || startTumbler?.color || 'Negro Mate',
      tumblerColorHex: initialColorHex || defaultCol?.hex || '#181a1f',
      panoramicImage: initialDesignImage || '',
      panoramicName: initialDesignName || '',
    }
  })
  const [rendering, setRendering] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [pasteNotice, setPasteNotice] = useState('')
  const [showAdvanced, setShowAdvanced] = useState(false)

  // Permitir pegar imagen directamente con Ctrl+V (ej. copiada de WhatsApp Web)
  useEffect(() => {
    const onPaste = async (event) => {
      const items = event.clipboardData?.items
      if (!items) return
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile()
          if (!file) continue
          try {
            const dataUrl = await readFileAsDataUrl(file)
            const isLightBg = await detectLightBackground(dataUrl)
            setConfig((prev) => ({
              ...prev,
              mode: 'panoramic',
              panoramicImage: dataUrl,
              panoramicName: 'Imagen pegada (Ctrl+V)',
              invertArtwork: isLightBg,
            }))
            setPasteNotice('¡Diseño pegado con Ctrl+V y proyectado en 360°!')
            window.setTimeout(() => setPasteNotice(''), 2800)
          } catch {
            // ignorar
          }
          break
        }
      }
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [])

  const selectedTumbler = useMemo(
    () => tumblers.find((t) => t.id === tumblerId) || tumblers[0],
    [tumblers, tumblerId],
  )

  const hasArtwork = useMemo(() => {
    if (config.mode === 'four-faces') {
      return Object.values(config.faces).some(Boolean)
    }
    return Boolean(config.panoramicImage)
  }, [config])

  // Renderizado en vivo con debounce ligero para fluidez al mover sliders
  useEffect(() => {
    let cancelled = false
    const timer = window.setTimeout(async () => {
      if (!canvasRef.current || !selectedTumbler) return
      setRendering(true)
      try {
        await render360ProposalSheet({
          canvas: canvasRef.current,
          tumbler: selectedTumbler,
          config,
          clientName,
          folio,
          width: 1280,
          height: 690,
        })
      } catch (err) {
        console.error('Error renderizando propuesta 360°:', err)
      } finally {
        if (!cancelled) setRendering(false)
      }
    }, 60)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [selectedTumbler, config, clientName, folio])

  const handlePanoramicFile = async (file) => {
    if (!file || !file.type.startsWith('image/')) return
    try {
      const dataUrl = await readFileAsDataUrl(file)
      const isLightBg = await detectLightBackground(dataUrl)
      setConfig((prev) => ({
        ...prev,
        mode: 'panoramic',
        panoramicImage: dataUrl,
        panoramicName: formatCleanDesignName(file.name),
        invertArtwork: isLightBg,
      }))
    } catch {
      window.alert('No se pudo cargar la imagen seleccionada.')
    }
  }

  const handleUploadPanoramic = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    await handlePanoramicFile(file)
    if (panoInputRef.current) panoInputRef.current.value = ''
  }

  const handleDropPanoramic = async (event) => {
    event.preventDefault()
    setIsDragging(false)
    const file = event.dataTransfer?.files?.[0]
    if (file) {
      await handlePanoramicFile(file)
    }
  }

  const applyQuickPreset = (presetId) => {
    if (presetId === 'logo') {
      setConfig((prev) => ({
        ...prev,
        processMode: 'vector',
        contrast: 1.75,
        intensity: 0.98,
        threshold: 45,
      }))
    } else if (presetId === 'photo') {
      setConfig((prev) => ({
        ...prev,
        processMode: 'halftone',
        contrast: 1.35,
        intensity: 0.95,
        threshold: 38,
      }))
    } else {
      setConfig((prev) => ({
        ...prev,
        processMode: 'etch',
        contrast: 1.4,
        intensity: 0.96,
        threshold: 36,
      }))
    }
  }

  const handleUploadFace = async (faceId, event) => {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      const dataUrl = await readFileAsDataUrl(file)
      const isLightBg = await detectLightBackground(dataUrl)
      setConfig((prev) => ({
        ...prev,
        mode: 'four-faces',
        invertArtwork: isLightBg,
        faces: {
          ...prev.faces,
          [faceId]: dataUrl,
        },
      }))
    } catch {
      window.alert('No se pudo cargar la imagen de esta cara.')
    }
    event.target.value = ''
  }

  const handleLoadSample = () => {
    const sampleUrl = createSample360ArtworkDataUrl()
    setConfig((prev) => ({
      ...prev,
      mode: 'panoramic',
      panoramicImage: sampleUrl,
      panoramicName: 'Muestra envolvente 360° (Geometría + Montañas + Brújula)',
      invertArtwork: false,
      rotationDeg: 0,
    }))
  }

  const handleDownloadHD = async () => {
    if (!selectedTumbler) return
    setExporting(true)
    try {
      const hdCanvas = await render360ProposalSheet({
        tumbler: selectedTumbler,
        config,
        clientName,
        folio,
        width: 2000,
        height: 1080,
      })
      const link = document.createElement('a')
      const safeName = (selectedTumbler.id || 'termo').replace(/[^a-z0-9-_]/gi, '-')
      link.download = `propuesta-360-${safeName}${folio ? `-${folio}` : ''}.png`
      link.href = hdCanvas.toDataURL('image/png')
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    } finally {
      setExporting(false)
    }
  }

  const handleDownloadLaserFile = async () => {
    if (!hasArtwork) return
    setExporting(true)
    try {
      const laserDataUrl = await renderLaserReadyFile(config)
      if (!laserDataUrl) return
      const link = document.createElement('a')
      const safeName = (selectedTumbler?.id || 'termo').replace(/[^a-z0-9-_]/gi, '-')
      link.download = `archivo-laser-360-${safeName}${folio ? `-${folio}` : ''}.png`
      link.href = laserDataUrl
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    } finally {
      setExporting(false)
    }
  }

  const buildCompactProposalDataUrl = async () => {
    const outCanvas = await render360ProposalSheet({
      tumbler: selectedTumbler,
      config,
      clientName,
      folio,
      width: 1120,
      height: 605,
    })
    return outCanvas.toDataURL('image/jpeg', 0.86)
  }

  const handleConfirmAttach = async () => {
    if (!onAttachProposal) return
    setExporting(true)
    try {
      const proposalDataUrl = await buildCompactProposalDataUrl()
      onAttachProposal({
        tumblerId: selectedTumbler.id,
        tumblerColorId: config.tumblerColorId || 'negro',
        tumblerColorName: config.tumblerColorName || selectedTumbler.color,
        tumblerColorHex: config.tumblerColorHex || '#181a1f',
        proposal360Image: proposalDataUrl,
        designName:
          config.mode === 'four-faces'
            ? 'Diseño personalizado 4 caras (360°)'
            : config.panoramicName || 'Diseño envolvente 360°',
        sourceDesignImage: config.mode === 'panoramic' ? config.panoramicImage : config.faces.front || '',
      })
    } finally {
      setExporting(false)
    }
  }

  const handleStartOrder = async () => {
    if (!onCreateOrderWithProposal) return
    setExporting(true)
    try {
      const proposalDataUrl = await buildCompactProposalDataUrl()
      onCreateOrderWithProposal({
        tumblerId: selectedTumbler.id,
        tumblerColorId: config.tumblerColorId || 'negro',
        tumblerColorName: config.tumblerColorName || selectedTumbler.color,
        tumblerColorHex: config.tumblerColorHex || '#181a1f',
        proposal360Image: proposalDataUrl,
        designName:
          config.mode === 'four-faces'
            ? 'Diseño personalizado 4 caras (360°)'
            : config.panoramicName || 'Diseño envolvente 360°',
        sourceDesignImage: config.mode === 'panoramic' ? config.panoramicImage : config.faces.front || '',
      })
    } finally {
      setExporting(false)
    }
  }

  const content = (
    <div className="space-y-7">
      {/* Encabezado */}
      <div className="studio-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-white">
              Estudio de Propuesta Visual — Grabado Láser 360° (4 Vistas)
            </h2>
            <p className="text-xs text-slate-400">
              Convierte el diseño a <strong className="text-slate-200">grabado láser real (acero inoxidable color plata)</strong>{' '}
              desgastando la pintura negra en las 4 vistas{' '}
              <strong className="text-amber-300">FRENTE · IZQUIERDA · REVERSO · DERECHA</strong>.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={handleLoadSample}>
            <Wand2 className="h-3.5 w-3.5 text-amber-400" />
            Probar ejemplo 360°
          </Button>

          <Button
            variant="success"
            size="sm"
            onClick={handleDownloadHD}
            disabled={exporting}
          >
            <Download className="h-4 w-4" />
            {exporting ? 'Generando...' : 'Propuesta PNG HD'}
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleDownloadLaserFile}
            disabled={exporting || !hasArtwork}
            className="border-sky-500/35 bg-sky-500/12 text-sky-300 hover:bg-sky-500/22"
            title="Descarga la tira 360° en Blanco/Negro lista para LightBurn o rotatorio láser"
          >
            <FileCode2 className="h-4 w-4" />
            Archivo Láser B/N
          </Button>

          {mode === 'modal' && onAttachProposal && (
            <Button size="sm" onClick={handleConfirmAttach} disabled={exporting}>
              <CheckCircle2 className="h-4 w-4" />
              Adjuntar Propuesta al Pedido
            </Button>
          )}

          {mode === 'page' && onCreateOrderWithProposal && (
            <Button size="sm" onClick={handleStartOrder} disabled={exporting}>
              <FilePlus2 className="h-4 w-4" />
              Cotizar Pedido con esta Propuesta
            </Button>
          )}

          {mode === 'modal' && onClose && (
            <Button variant="outline" size="icon-sm" onClick={onClose} aria-label="Cerrar">
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Lienzo 4 vistas (FRENTE · IZQUIERDA · REVERSO · DERECHA) con bisel de estudio */}
      <div className="studio-card overflow-hidden rounded-2xl p-2">
        <div className="relative overflow-hidden rounded-xl bg-[#ddd7cf] ring-1 ring-black/15">
          <canvas
            ref={canvasRef}
            className="block h-auto w-full"
          />

          {rendering && (
            <div className="pointer-events-none absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-slate-950/85 px-3 py-1 text-[11px] font-semibold text-amber-300 backdrop-blur">
              <RefreshCw className="h-3 w-3 animate-spin" />
              Proyectando 360°...
            </div>
          )}

          {!hasArtwork && (
            <div className="pointer-events-none absolute inset-x-0 top-3 flex justify-center px-4">
              <div className="rounded-full border border-white/10 bg-slate-950/85 px-4 py-1.5 text-xs font-semibold text-amber-200 shadow-lg backdrop-blur">
                Sube abajo tu diseño 360° (o haz clic en “Probar diseño ejemplo 360°”) para ver el
                grabado en acero plata en las 4 vistas
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Panel de controles */}
      <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
        {/* Izquierda: Termo + Carga de diseño */}
        <div className="studio-card space-y-5 rounded-2xl p-6 sm:p-7 lg:col-span-6">
          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-amber-400">
              1. Modelo de termo para la propuesta
            </label>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {tumblers.map((t) => {
                const active = selectedTumbler?.id === t.id
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTumblerId(t.id)}
                    className={`flex items-center gap-3 rounded-xl border p-2.5 text-left transition ${
                      active
                        ? 'border-amber-500 bg-amber-500/15'
                        : 'border-slate-800 bg-slate-950/70 hover:border-slate-700'
                    }`}
                  >
                    <div className="product-stage flex h-12 w-12 shrink-0 items-center justify-center rounded-lg p-1">
                      <img
                        src={t.studioImage || t.image}
                        alt={t.name}
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-white">{t.name}</p>
                      <p className="truncate text-[11px] text-slate-400">{t.capacity}</p>
                    </div>
                  </button>
                )
              })}
            </div>
            <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
              <TumblerColorPicker
                tumbler={selectedTumbler}
                selectedColorId={config.tumblerColorId}
                selectedColorName={config.tumblerColorName}
                selectedColorHex={config.tumblerColorHex}
                onSelectColor={(color) =>
                  setConfig((prev) => ({
                    ...prev,
                    tumblerColorId: color.id,
                    tumblerColorName: color.name,
                    tumblerColorHex: color.hex,
                  }))
                }
                compact
                label="Color del termo en la propuesta"
              />
            </div>
          </div>

          {/* Modo de carga: 1 tira continua vs 4 caras */}
          <div className="border-t border-slate-800 pt-4">
            <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-amber-400">
              2. Diseño del cliente
            </label>

            <div className="mb-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConfig((prev) => ({ ...prev, mode: 'panoramic' }))}
                className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                  config.mode === 'panoramic'
                    ? 'border-amber-500 bg-amber-500 text-slate-950'
                    : 'border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800'
                }`}
              >
                Tira Panorámica 360° (1 archivo)
              </button>
              <button
                type="button"
                onClick={() => setConfig((prev) => ({ ...prev, mode: 'four-faces' }))}
                className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                  config.mode === 'four-faces'
                    ? 'border-amber-500 bg-amber-500 text-slate-950'
                    : 'border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800'
                }`}
              >
                4 Caras Independientes
              </button>
            </div>

            {config.mode === 'panoramic' ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault()
                  setIsDragging(true)
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDropPanoramic}
                className="space-y-2.5"
              >
                <input
                  ref={panoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleUploadPanoramic}
                  className="hidden"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => panoInputRef.current?.click()}
                    className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-3.5 text-xs font-bold transition ${
                      isDragging
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                        : 'border-amber-500/50 bg-slate-950 text-amber-300 hover:bg-slate-900'
                    }`}
                  >
                    <ImagePlus className="h-4 w-4" />
                    {isDragging
                      ? 'Suelta aquí tu diseño 360°'
                      : config.panoramicImage
                        ? `Cambiar archivo (${config.panoramicName || 'Diseño cargado'})`
                        : 'Subir, arrastrar o pegar (Ctrl+V) diseño 360°'}
                  </button>
                  {config.panoramicImage && (
                    <button
                      type="button"
                      onClick={() =>
                        setConfig((prev) => ({ ...prev, panoramicImage: '', panoramicName: '' }))
                      }
                      className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-3.5 text-rose-300 hover:bg-rose-500/20"
                      title="Quitar diseño"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
                {pasteNotice && (
                  <p className="text-xs font-bold text-emerald-400">{pasteNotice}</p>
                )}
                <p className="text-[11px] text-slate-400">
                  Tip rápido: copia cualquier imagen directo desde WhatsApp Web y presiona{' '}
                  <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                    Ctrl + V
                  </kbd>{' '}
                  aquí — detectamos el fondo blanco automáticamente.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                {VIEWS_360.map((view) => {
                  const hasFace = Boolean(config.faces[view.id])
                  return (
                    <div
                      key={view.id}
                      className="rounded-xl border border-slate-800 bg-slate-950 p-2.5"
                    >
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className="text-[11px] font-bold text-amber-300">{view.label}</span>
                        {hasFace && (
                          <button
                            type="button"
                            onClick={() =>
                              setConfig((prev) => ({
                                ...prev,
                                faces: { ...prev.faces, [view.id]: '' },
                              }))
                            }
                            className="text-rose-400 hover:text-rose-300"
                            title="Quitar imagen"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                      <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-700 bg-slate-900 px-2 py-2 text-[11px] font-semibold text-slate-300 hover:border-amber-500/50 hover:text-amber-300">
                        <ImagePlus className="h-3.5 w-3.5" />
                        <span>{hasFace ? 'Cambiar' : 'Subir'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleUploadFace(view.id, e)}
                          className="hidden"
                        />
                      </label>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* Derecha: Ajustes de proyección cilíndrica y efecto láser */}
        <div className="studio-card space-y-5 rounded-2xl p-6 sm:p-7 lg:col-span-6">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-400">
              <Sliders className="h-3.5 w-3.5" />
              3. Conversión a Grabado Acero Plata y Cilindro
            </span>
            <button
              type="button"
              onClick={() =>
                setConfig((prev) => ({
                  ...DEFAULT_360_CONFIG,
                  mode: prev.mode,
                  panoramicImage: prev.panoramicImage,
                  panoramicName: prev.panoramicName,
                  faces: prev.faces,
                }))
              }
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 hover:text-white"
            >
              <RotateCcw className="h-3 w-3" />
              Restablecer ajustes
            </button>
          </div>

          {/* Selector rápido del tipo de diseño / desgaste de pintura */}
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold text-slate-300">
              Preset rápido según el diseño (desgaste a acero plata)
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {LASER_PROCESS_MODES.map((pm) => {
                const active = config.processMode === pm.id
                return (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() =>
                      applyQuickPreset(
                        pm.id === 'vector' ? 'logo' : pm.id === 'halftone' ? 'photo' : 'etch',
                      )
                    }
                    className={`rounded-xl border p-2.5 text-left transition ${
                      active
                        ? 'border-amber-500 bg-amber-500/15 text-amber-200'
                        : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <p className="text-[11px] font-bold">{pm.label}</p>
                    <p className="mt-0.5 text-[10px] leading-snug text-slate-400">
                      {pm.description}
                    </p>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Controles principales visibles: Rotación con accesos rápidos + Altura + Invertir */}
          <div className="space-y-3">
            <div>
              <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-slate-300">Rotación inicial (qué queda al FRENTE)</span>
                <div className="flex items-center gap-1">
                  {[0, 90, 180, 270].map((deg) => (
                    <button
                      key={deg}
                      type="button"
                      onClick={() => setConfig((prev) => ({ ...prev, rotationDeg: deg }))}
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                        config.rotationDeg === deg
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {deg}°
                    </button>
                  ))}
                  <span className="ml-1 font-mono font-bold text-amber-300">
                    {config.rotationDeg}°
                  </span>
                </div>
              </div>
              <Slider
                min={0}
                max={360}
                step={5}
                value={config.rotationDeg}
                onValueChange={(val) => setConfig((prev) => ({ ...prev, rotationDeg: val }))}
              />
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="studio-well flex items-center justify-between rounded-xl px-3 py-2.5 text-xs text-slate-200">
                <label htmlFor="invert-art-switch" className="cursor-pointer">
                  Invertir blanco/negro (fondo blanco)
                </label>
                <Switch
                  id="invert-art-switch"
                  checked={config.invertArtwork}
                  onCheckedChange={(checked) =>
                    setConfig((prev) => ({ ...prev, invertArtwork: checked }))
                  }
                />
              </div>

              <div className="studio-well flex items-center justify-between rounded-xl px-3 py-2.5 text-xs text-slate-200">
                <label htmlFor="header-360-switch" className="cursor-pointer">
                  Mostrar título en la lámina
                </label>
                <Switch
                  id="header-360-switch"
                  checked={config.showHeader}
                  onCheckedChange={(checked) =>
                    setConfig((prev) => ({ ...prev, showHeader: checked }))
                  }
                />
              </div>
            </div>
          </div>

          {/* Ajustes finos colapsables para mantener la vista limpia */}
          <div className="border-t border-slate-800 pt-2">
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="flex w-full items-center justify-between rounded-xl bg-slate-950/60 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800/80"
            >
              <span>Ajustes finos (altura, posición, contraste, intensidad y repetición)</span>
              {showAdvanced ? (
                <ChevronUp className="h-4 w-4 text-amber-400" />
              ) : (
                <ChevronDown className="h-4 w-4 text-slate-400" />
              )}
            </button>

            {showAdvanced && (
              <div className="mt-3 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-slate-300">Altura del grabado</span>
                    <span className="font-mono font-bold text-amber-300">
                      {Math.round(config.verticalScale * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.4}
                    max={1}
                    step={0.02}
                    value={config.verticalScale}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, verticalScale: Number(e.target.value) }))
                    }
                    className="w-full accent-amber-500"
                  />
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-slate-300">Posición vertical</span>
                    <span className="font-mono font-bold text-amber-300">
                      {Math.round(config.verticalOffset * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-0.18}
                    max={0.18}
                    step={0.01}
                    value={config.verticalOffset}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, verticalOffset: Number(e.target.value) }))
                    }
                    className="w-full accent-amber-500"
                  />
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-slate-300">Contraste láser</span>
                    <span className="font-mono font-bold text-amber-300">
                      {config.contrast.toFixed(2)}x
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.7}
                    max={2.2}
                    step={0.05}
                    value={config.contrast}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, contrast: Number(e.target.value) }))
                    }
                    className="w-full accent-amber-500"
                  />
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-slate-300">Fuerza acero grabado</span>
                    <span className="font-mono font-bold text-amber-300">
                      {Math.round(config.intensity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.35}
                    max={1}
                    step={0.03}
                    value={config.intensity}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, intensity: Number(e.target.value) }))
                    }
                    className="w-full accent-amber-500"
                  />
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-slate-300">Recorte fondo negro</span>
                    <span className="font-mono font-bold text-amber-300">{config.threshold}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={110}
                    step={2}
                    value={config.threshold}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, threshold: Number(e.target.value) }))
                    }
                    className="w-full accent-amber-500"
                  />
                </div>

                {config.mode === 'panoramic' && (
                  <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-200">
                    <span>Repetición en 360°</span>
                    <div className="flex gap-1.5">
                      {[1, 2].map((rep) => (
                        <button
                          key={rep}
                          type="button"
                          onClick={() => setConfig((prev) => ({ ...prev, tileRepeatX: rep }))}
                          className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                            config.tileRepeatX === rep
                              ? 'bg-amber-500 text-slate-950'
                              : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          {rep}x
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )

  if (mode === 'modal') {
    return (
      <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/85 p-3 sm:p-6 backdrop-blur-sm">
        <div className="mx-auto max-w-6xl">{content}</div>
      </div>
    )
  }

  return content
}
