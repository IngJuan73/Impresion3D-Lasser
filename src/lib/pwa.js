import { APP_BASE_URL, assetUrl } from './assets'

let deferredInstallPrompt = null
let waitingServiceWorker = null
let swRegistration = null
let installedState = false
let initialized = false

const listeners = new Set()

function notifyListeners() {
  const snapshot = getPwaSnapshot()
  listeners.forEach((cb) => {
    try {
      cb(snapshot)
    } catch {
      // ignorar errores de suscriptores
    }
  })
}

export function isStandalonePwa() {
  if (typeof window === 'undefined') return false
  return (
    window.matchMedia?.('(display-mode: standalone)')?.matches === true ||
    window.matchMedia?.('(display-mode: window-controls-overlay)')?.matches === true ||
    window.navigator.standalone === true
  )
}

export function isIosDevice() {
  if (typeof window === 'undefined') return false
  const ua = window.navigator.userAgent || ''
  const isClassicIos = /iPad|iPhone|iPod/.test(ua) && !window.MSStream
  const isIpadOs =
    window.navigator.platform === 'MacIntel' && Number(window.navigator.maxTouchPoints) > 1
  return isClassicIos || isIpadOs
}

export function isIosSafari() {
  if (!isIosDevice()) return false
  const ua = window.navigator.userAgent || ''
  return /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua)
}

export function isMobileDevice() {
  if (typeof window === 'undefined') return false
  const ua = window.navigator.userAgent || ''
  return /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || isIosDevice()
}

export function getPwaSnapshot() {
  return {
    canNativeInstall: Boolean(deferredInstallPrompt),
    isInstalled: installedState || isStandalonePwa(),
    updateAvailable: Boolean(waitingServiceWorker),
    iosDevice: isIosDevice(),
    iosSafari: isIosSafari(),
    isMobile: isMobileDevice(),
  }
}

export function subscribePwaState(listener) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export async function promptNativeInstall() {
  if (!deferredInstallPrompt) return { supported: false, outcome: 'unavailable' }
  const promptEvent = deferredInstallPrompt
  deferredInstallPrompt = null
  notifyListeners()

  try {
    await promptEvent.prompt()
    const choice = await promptEvent.userChoice
    if (choice?.outcome === 'accepted') {
      installedState = true
      notifyListeners()
    }
    return { supported: true, outcome: choice?.outcome || 'dismissed' }
  } catch {
    return { supported: true, outcome: 'dismissed' }
  }
}

export function applyPwaUpdate() {
  if (waitingServiceWorker) {
    waitingServiceWorker.postMessage({ type: 'SKIP_WAITING' })
    return true
  }
  if (swRegistration?.waiting) {
    swRegistration.waiting.postMessage({ type: 'SKIP_WAITING' })
    return true
  }
  window.location.reload()
  return false
}

export function registerPwaServiceWorker() {
  if (typeof window === 'undefined' || initialized) return
  initialized = true
  installedState = isStandalonePwa()

  // Capturar beforeinstallprompt globalmente desde el arranque (evita perder el evento en Android)
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    deferredInstallPrompt = event
    notifyListeners()
  })

  window.addEventListener('appinstalled', () => {
    installedState = true
    deferredInstallPrompt = null
    notifyListeners()
  })

  try {
    const standaloneMedia = window.matchMedia('(display-mode: standalone)')
    const onDisplayModeChange = () => {
      installedState = isStandalonePwa()
      notifyListeners()
    }
    if (typeof standaloneMedia.addEventListener === 'function') {
      standaloneMedia.addEventListener('change', onDisplayModeChange)
    }
  } catch {
    // ignorar navegadores sin soporte
  }

  if (!('serviceWorker' in navigator)) return

  let reloading = false
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading) return
    reloading = true
    window.location.reload()
  })

  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(assetUrl('sw.js'), { scope: APP_BASE_URL })
      .then((registration) => {
        swRegistration = registration

        if (registration.waiting && navigator.serviceWorker.controller) {
          waitingServiceWorker = registration.waiting
          notifyListeners()
        }

        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing
          if (!newWorker) return
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              waitingServiceWorker = newWorker
              notifyListeners()
            }
          })
        })

        // Revisar actualizaciones cuando el usuario vuelve a abrir la app instalada
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            registration.update().catch(() => {})
          }
        })
      })
      .catch(() => {
        // Silencioso en entornos sin soporte SW o contextos inseguros
      })
  })
}
