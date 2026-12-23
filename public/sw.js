const CACHE_NAME = 'ingeniebros3d-pwa-v3'
const STATIC_CACHE = 'ingeniebros3d-static-v3'
const FONT_CACHE = 'ingeniebros3d-fonts-v1'

const SCOPE_PATH = new URL(self.registration.scope).pathname.replace(/\/+$/, '')

function scoped(path) {
  const clean = path.replace(/^\/+/, '')
  return `${SCOPE_PATH}/${clean}`
}

const PRECACHE_URLS = [
  scoped(''),
  scoped('offline.html'),
  scoped('manifest.webmanifest'),
  scoped('favicon.svg'),
  scoped('icons/icon-192.png'),
  scoped('icons/icon-512.png'),
  scoped('icons/icon-maskable-512.png'),
  scoped('icons/apple-touch-icon.png'),
  scoped('images/propuestas/propuesta-360-owala-32oz.jpg'),
  scoped('images/propuestas/propuesta-360-meway-20oz.jpg'),
  scoped('images/termos/owala-freesip-32oz-very-very-dark.png'),
  scoped('images/termos/meway-20oz-vaso-tapa-pajita.jpg'),
  scoped('images/termos/meway-20oz-studio-blank.jpg'),
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled(PRECACHE_URLS.map((url) => cache.add(url))),
      ),
  )
})

self.addEventListener('activate', (event) => {
  const keepCaches = new Set([CACHE_NAME, STATIC_CACHE, FONT_CACHE])
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !keepCaches.has(key))
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting()
  }
})

function stripScope(pathname) {
  if (SCOPE_PATH && pathname.startsWith(SCOPE_PATH)) {
    return pathname.slice(SCOPE_PATH.length) || '/'
  }
  return pathname
}

function isViteDevPath(relativePath) {
  return (
    relativePath.startsWith('/@vite') ||
    relativePath.startsWith('/@react-refresh') ||
    relativePath.startsWith('/@id/') ||
    relativePath.startsWith('/@fs/') ||
    relativePath.startsWith('/src/') ||
    relativePath.includes('node_modules/.vite')
  )
}

function isCacheableStaticAsset(relativePath) {
  return (
    relativePath.startsWith('/assets/') ||
    relativePath.startsWith('/images/') ||
    relativePath.startsWith('/Productos/') ||
    relativePath.startsWith('/Categorias/') ||
    relativePath.startsWith('/icons/') ||
    relativePath.startsWith('/catalogos/') ||
    relativePath === '/favicon.svg' ||
    relativePath === '/manifest.webmanifest'
  )
}

function isGoogleFontOrigin(origin) {
  return origin === 'https://fonts.googleapis.com' || origin === 'https://fonts.gstatic.com'
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)

  // Cachear Google Fonts con Stale-While-Revalidate para carga rápida y offline móvil
  if (isGoogleFontOrigin(url.origin)) {
    event.respondWith(
      caches.open(FONT_CACHE).then(async (cache) => {
        const cached = await cache.match(request)
        const networkPromise = fetch(request)
          .then((response) => {
            if (response && (response.ok || response.type === 'opaque')) {
              cache.put(request, response.clone())
            }
            return response
          })
          .catch(() => null)
        return cached || (await networkPromise) || Response.error()
      }),
    )
    return
  }

  if (url.origin !== self.location.origin) return

  const relativePath = stripScope(url.pathname)
  if (isViteDevPath(relativePath)) return

  // Navegación HTML: Network-First con respaldo en caché (soporta ?source=pwa, ?admin=1, etc.)
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone()
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(scoped(''), copy)
            })
          }
          return response
        })
        .catch(async () => {
          const exact = await caches.match(request, { ignoreSearch: true })
          if (exact) return exact
          const home = await caches.match(scoped(''), { ignoreSearch: true })
          if (home) return home
          return caches.match(scoped('offline.html'))
        }),
    )
    return
  }

  // Recursos estáticos: Stale-While-Revalidate
  if (isCacheableStaticAsset(relativePath)) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const cached = await cache.match(request)
        const networkPromise = fetch(request)
          .then((response) => {
            if (response && response.ok) {
              cache.put(request, response.clone())
            }
            return response
          })
          .catch(() => null)

        return cached || (await networkPromise) || Response.error()
      }),
    )
  }
})
