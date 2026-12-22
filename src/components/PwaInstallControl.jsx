import { useEffect, useState } from 'react'
import { CheckCircle2, Download, Share, Smartphone, WifiOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { isIosSafari, isStandalonePwa } from '../lib/pwa'

export function usePwaInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState(null)
  const [isInstalled, setIsInstalled] = useState(() => isStandalonePwa())
  const [isOnline, setIsOnline] = useState(
    typeof navigator === 'undefined' ? true : navigator.onLine,
  )
  const [guideOpen, setGuideOpen] = useState(false)

  useEffect(() => {
    const handleBeforeInstall = (event) => {
      event.preventDefault()
      setDeferredPrompt(event)
    }

    const handleInstalled = () => {
      setIsInstalled(true)
      setDeferredPrompt(null)
      setGuideOpen(false)
    }

    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)

    window.addEventListener('beforeinstallprompt', handleBeforeInstall)
    window.addEventListener('appinstalled', handleInstalled)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall)
      window.removeEventListener('appinstalled', handleInstalled)
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  const triggerInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt()
      try {
        const choice = await deferredPrompt.userChoice
        if (choice?.outcome === 'accepted') {
          setIsInstalled(true)
        }
      } catch {
        // Usuario cerró el diálogo
      }
      setDeferredPrompt(null)
      return
    }
    setGuideOpen(true)
  }

  return {
    canNativeInstall: Boolean(deferredPrompt),
    isInstalled,
    isOnline,
    iosSafari: isIosSafari(),
    guideOpen,
    setGuideOpen,
    triggerInstall,
  }
}

export function PwaOfflineBanner({ isOnline }) {
  if (isOnline) return null
  return (
    <div
      role="status"
      className="border-b border-amber-500/30 bg-amber-500/15 px-4 py-2 text-center text-xs font-semibold text-amber-200"
    >
      <span className="inline-flex items-center gap-2">
        <WifiOff className="h-3.5 w-3.5 text-amber-400" />
        Modo sin conexión activo · Puedes seguir explorando el catálogo y tu carrito guardado.
      </span>
    </div>
  )
}

export function PwaInstallGuideDialog({ open, onClose, iosSafari }) {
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
                  Selecciona <strong className="text-white">“Agregar a pantalla de inicio”</strong>{' '}
                  y confirma con <strong className="text-white">Agregar</strong>.
                </span>
              </li>
            </ol>
          ) : (
            <ol className="space-y-3">
              <li className="studio-well flex items-start gap-3 rounded-xl p-3.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-500 font-mono text-xs font-extrabold text-slate-950">
                  1
                </span>
                <span>
                  En Chrome, Edge o Android, toca el ícono de{' '}
                  <strong className="inline-flex items-center gap-1 text-white">
                    <Download className="h-3.5 w-3.5 text-amber-400" /> Instalar aplicación
                  </strong>{' '}
                  en la barra de direcciones o en el menú <strong className="text-white">⋮</strong>.
                </span>
              </li>
              <li className="studio-well flex items-start gap-3 rounded-xl p-3.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-500 font-mono text-xs font-extrabold text-slate-950">
                  2
                </span>
                <span>
                  Confirma <strong className="text-white">Instalar</strong> para abrir Ingeniebros
                  3D en ventana propia como app nativa.
                </span>
              </li>
            </ol>
          )}

          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 text-[11px] text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            Tu carrito y catálogo funcionan rápido incluso con conexión inestable.
          </div>

          <Button className="w-full" onClick={onClose}>
            Entendido
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
