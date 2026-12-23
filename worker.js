const SUBPATH_PREFIX = '/Ingeniebros3D'

function isSecretSupabaseKey(key) {
  const value = String(key || '').trim()
  if (!value) return false
  if (value.startsWith('sb_secret_')) return true
  const parts = value.split('.')
  if (parts.length === 3 && parts[0].startsWith('eyJ')) {
    try {
      const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
      const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4)
      const payload = JSON.parse(atob(padded))
      if (payload?.role === 'service_role') return true
    } catch {
      // Ignorar JWT malformado
    }
  }
  return false
}

function getPublicRuntimeEnv(env) {
  if (!env || typeof env !== 'object') return null
  const supabaseUrl = String(env.VITE_SUPABASE_URL || env.SUPABASE_URL || '')
    .trim()
    .replace(/\/+$/, '')
  const supabaseAnonKey = String(
    env.VITE_SUPABASE_ANON_KEY ||
      env.SUPABASE_PUBLISHABLE_KEY ||
      env.VITE_SUPABASE_PUBLISHABLE_KEY ||
      env.SUPABASE_ANON_KEY ||
      '',
  ).trim()

  if (!supabaseUrl || !supabaseAnonKey || isSecretSupabaseKey(supabaseAnonKey)) {
    return null
  }
  return { supabaseUrl, supabaseAnonKey }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)

    if (url.pathname.toLowerCase() === SUBPATH_PREFIX.toLowerCase()) {
      url.pathname = `${SUBPATH_PREFIX}/`
      return Response.redirect(url.toString(), 308)
    }

    let assetPath = url.pathname
    if (assetPath.toLowerCase().startsWith(`${SUBPATH_PREFIX.toLowerCase()}/`)) {
      assetPath = assetPath.slice(SUBPATH_PREFIX.length) || '/'
    }

    if (assetPath === '/') {
      assetPath = '/index.html'
    }

    const assetUrl = new URL(url.toString())
    assetUrl.pathname = assetPath

    const response = await env.ASSETS.fetch(new Request(assetUrl.toString(), request))

    if (assetPath === '/sw.js') {
      const headers = new Headers(response.headers)
      headers.set('Service-Worker-Allowed', `${SUBPATH_PREFIX}/`)
      headers.set('Cache-Control', 'no-cache, no-store, must-revalidate')
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      })
    }

    if (assetPath === '/manifest.webmanifest') {
      const headers = new Headers(response.headers)
      headers.set('Content-Type', 'application/manifest+json; charset=utf-8')
      headers.set('Cache-Control', 'public, max-age=3600')
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      })
    }

    const contentType = response.headers.get('content-type') || ''
    if (contentType.includes('text/html')) {
      const runtimeEnv = getPublicRuntimeEnv(env)
      if (runtimeEnv) {
        const html = await response.text()
        const safeJson = JSON.stringify(runtimeEnv).replace(/</g, '\\u003c')
        const injection = `<script>window.__ING3D_ENV__=${safeJson};</script>`
        const updatedHtml = html.includes('</head>')
          ? html.replace('</head>', `    ${injection}\n  </head>`)
          : `${injection}\n${html}`
        const headers = new Headers(response.headers)
        headers.set('Cache-Control', 'no-cache, no-store, must-revalidate')
        headers.delete('content-length')
        return new Response(updatedHtml, {
          status: response.status,
          statusText: response.statusText,
          headers,
        })
      }
    }

    return response
  },
}
