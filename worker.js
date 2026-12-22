const SUBPATH_PREFIX = '/Ingeniebros3D'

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

    return response
  },
}
