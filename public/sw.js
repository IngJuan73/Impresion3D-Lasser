const CACHE_NAME = 'ingeniebros3d-pwa-v2'
const STATIC_CACHE = 'ingeniebros3d-static-v2'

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
  scoped('icons/apple-touch-icon.png'),
  scoped('images/propuestas/propuesta-360-owala-32oz.jpg'),
  scoped('images/propuestas/propuesta-360-meway-20oz.jpg'),
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS).catch(() => {}))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME && key !== STATIC_CACHE)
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

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  const relativePath = stripScope(url.pathname)
  if (isViteDevPath(relativePath)) return

  // Navegación HTML: Network-First con respaldo en caché y offline.html
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone()
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
          }
          return response
        })
        .catch(async () => {
          const cached = await caches.match(request)
          if (cached) return cached
          const home = await caches.match(scoped(''))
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
