import { useEffect, useState } from 'react'
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  PlusSquare,
  RefreshCw,
  Share,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react'
import BrandLogo from './BrandLogo'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { copyTextToClipboard } from '../lib/clipboard'
import {
  applyPwaUpdate,
  getPwaSnapshot,
  promptNativeInstall,
  subscribePwaState,
} from '../lib/pwa'

const DISMISS_STORAGE_KEY = 'ing3d_pwa_banner_dismissed_until'
const DISMISS_TTL_MS = 7 * 24 * 60 * 60 * 1000 // 7 días

function isBannerDismissed() {
  try {
    const raw = window.localStorage.getItem(DISMISS_STORAGE_KEY)
    const until = Number(raw || 0)
    return Number.isFinite(until) && until > Date.now()
  } catch {
    return false
  }
}

function saveBannerDismissal() {
  try {
    window.localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now() + DISMISS_TTL_MS))
  } catch {
    // ignorar cuota
  }
}

export function usePwaInstall() {
  const [snapshot, setSnapshot] = useState(() => getPwaSnapshot())
  const [isOnline, setIsOnline] = useState(
    typeof navigator === 'undefined' ? true : navigator.onLine,
  )
  const [guideOpen, setGuideOpen] = useState(false)
  const [bannerDismissed, setBannerDismissed] = useState(() => isBannerDismissed())

  useEffect(() => {
    setSnapshot(getPwaSnapshot())
    const unsubscribe = subscribePwaState((next) => setSnapshot(next))

    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      unsubscribe()
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  const triggerInstall = async () => {
    if (snapshot.canNativeInstall) {
      const res = await promptNativeInstall()
      if (res.supported) return
    }
    setGuideOpen(true)
  }

  const dismissBanner = () => {
    saveBannerDismissal()
    setBannerDismissed(true)
  }

  return {
    canNativeInstall: snapshot.canNativeInstall,
    isInstalled: snapshot.isInstalled,
    updateAvailable: snapshot.updateAvailable,
    iosDevice: snapshot.iosDevice,
    iosSafari: snapshot.iosSafari,
    isMobile: snapshot.isMobile,
    isOnline,
    guideOpen,
    setGuideOpen,
    bannerDismissed,
    dismissBanner,
    triggerInstall,
    applyUpdate: applyPwaUpdate,
  }
}

export function PwaOfflineBanner({ isOnline, mode = 'store' }) {
  if (isOnline) return null
  return (
    <div
      role="status"
      className="no-print safe-pt border-b border-amber-500/30 bg-amber-500/15 px-4 py-2 text-center text-xs font-semibold text-amber-200"
    >
      <span className="inline-flex items-center gap-2">
        <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-400" />
        {mode === 'admin'
          ? 'Modo sin conexión · Los cambios se guardan en este dispositivo y se sincronizarán al recuperar señal.'
          : 'Modo sin conexión activo · Puedes seguir explorando el catálogo y tu carrito guardado.'}
      </span>
    </div>
  )
}

export function PwaUpdateBanner({ updateAvailable, onUpdate }) {
  if (!updateAvailable) return null
  return (
    <div
      role="status"
      className="no-print animate-fade-up fixed inset-x-3 top-3 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-emerald-400/40 bg-slate-950/95 px-4 py-3 text-xs text-slate-100 shadow-2xl backdrop-blur-xl"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
          <RefreshCw className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="font-bold text-white">Nueva versión disponible</p>
          <p className="truncate text-[11px] text-slate-400">
            Actualiza para cargar las mejoras más recientes.
          </p>
        </div>
      </div>
      <Button size="sm" variant="successSolid" onClick={onUpdate} className="shrink-0">
        Actualizar
      </Button>
    </div>
  )
}

export function PwaMobileInstallBanner({
  isInstalled,
  bannerDismissed,
  canNativeInstall,
  iosDevice,
  isMobile,
  onInstall,
  onDismiss,
}) {
  if (isInstalled || bannerDismissed) return null
  if (!canNativeInstall && !iosDevice && !isMobile) return null

  return (
    <div className="no-print animate-fade-up fixed inset-x-3 bottom-[4.75rem] z-30 mx-auto max-w-md lg:hidden">
      <div className="flex items-center gap-3 rounded-2xl border border-amber-400/35 bg-[#0b1222]/96 px-3.5 py-2.5 shadow-[0_14px_34px_-8px_rgba(0,0,0,0.85)] backdrop-blur-xl">
        <BrandLogo className="h-10 w-10 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-extrabold text-white">Instala Ingeniebros 3D</p>
          <p className="truncate text-[11px] text-slate-400">
            {canNativeInstall
              ? 'Acceso instantáneo y modo sin conexión'
              : 'Agrégala a tu pantalla de inicio como app'}
          </p>
        </div>
        <Button size="sm" onClick={onInstall} className="h-8 shrink-0 px-3 text-xs">
          <Download className="h-3.5 w-3.5" />
          Instalar
        </Button>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Cerrar aviso de instalación"
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}

export function PwaInstallGuideDialog({ open, onClose, iosDevice, iosSafari }) {
  const [copiedUrl, setCopiedUrl] = useState(false)

  const handleCopyCurrentUrl = async () => {
    const url = typeof window !== 'undefined' ? window.location.href : ''
    if (!url) return
    const ok = await copyTextToClipboard(url)
    if (ok) {
      setCopiedUrl(true)
      window.setTimeout(() => setCopiedUrl(false), 2200)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent
        className="max-w-md"
        accentClass="bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500"
        onClose={onClose}
      >
        <DialogHeader className="px-6 py-5">
          <div className="flex items-center gap-2.5 pr-8">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-500/15 text-amber-300">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle>Instalar App Ingeniebros 3D</DialogTitle>
              <DialogDescription>
                Acceso directo en tu pantalla de inicio y modo sin conexión (PWA).
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 px-6 pb-6 text-xs leading-relaxed text-slate-300">
          {iosSafari ? (
            <ol className="space-y-3">
              <li className="studio-well flex items-start gap-3 rounded-xl p-3.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-500 font-mono text-xs font-extrabold text-slate-950">
                  1
                </span>
                <span>
                  Toca el botón{' '}
                  <strong className="inline-flex items-center gap-1 text-white">
                    <Share className="h-3.5 w-3.5 text-amber-400" /> Compartir
                  </strong>{' '}
                  en la barra inferior de Safari.
                </span>
              </li>
              <li className="studio-well flex items-start gap-3 rounded-xl p-3.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-500 font-mono text-xs font-extrabold text-slate-950">
                  2
                </span>
                <span>
                  Desliza y toca{' '}
                  <strong className="inline-flex items-center gap-1 text-white">
                    <PlusSquare className="h-3.5 w-3.5 text-amber-400" /> Agregar a pantalla de
                    inicio
                  </strong>
                  .
                </span>
              </li>
              <li className="studio-well flex items-start gap-3 rounded-xl p-3.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-500 font-mono text-xs font-extrabold text-slate-950">
                  3
                </span>
                <span>
                  Toca <strong className="text-white">Agregar</strong> arriba a la derecha para
                  abrirla en pantalla completa sin barras del navegador.
                </span>
              </li>
            </ol>
          ) : iosDevice ? (
            <div className="space-y-3">
              <div className="studio-well space-y-2 rounded-xl p-3.5">
                <p className="font-bold text-white">Estás en iPhone / iPad fuera de Safari</p>
                <p className="text-slate-300">
                  En iOS, Apple permite instalar apps en pantalla de inicio desde{' '}
                  <strong className="text-amber-300">Safari</strong>. Copia el enlace, ábrelo en
                  Safari y selecciona <strong className="text-white">Compartir → Agregar a pantalla de inicio</strong>.
                </p>
              </div>
              <Button variant="secondary" className="w-full" onClick={handleCopyCurrentUrl}>
                {copiedUrl ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-400" />
                    Enlace copiado — pégalo en Safari
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    Copiar enlace para abrir en Safari
                  </>
                )}
              </Button>
            </div>
          ) : (
            <ol className="space-y-3">
              <li className="studio-well flex items-start gap-3 rounded-xl p-3.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-500 font-mono text-xs font-extrabold text-slate-950">
                  1
                </span>
                <span>
                  En Chrome, Edge o Samsung Internet, abre el menú{' '}
                  <strong className="text-white">⋮</strong> y elige{' '}
                  <strong className="inline-flex items-center gap-1 text-white">
                    <Download className="h-3.5 w-3.5 text-amber-400" /> Instalar aplicación
                  </strong>{' '}
                  (o <strong className="text-white">Agregar a pantalla principal</strong>).
                </span>
              </li>
              <li className="studio-well flex items-start gap-3 rounded-xl p-3.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-500 font-mono text-xs font-extrabold text-slate-950">
                  2
                </span>
                <span>
                  Confirma <strong className="text-white">Instalar</strong> para abrir Ingeniebros
                  3D en pantalla completa como app nativa.
                </span>
              </li>
            </ol>
          )}

          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 text-[11px] text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            Carga más rápido, se abre en pantalla completa y funciona incluso con señal inestable.
          </div>

          <Button className="w-full" onClick={onClose}>
            Entendido
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
