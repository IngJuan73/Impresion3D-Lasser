const RAW_BASE = import.meta.env.BASE_URL || '/'
export const APP_BASE_URL = RAW_BASE.endsWith('/') ? RAW_BASE : `${RAW_BASE}/`

/**
 * Resuelve rutas de archivos dentro de /public para funcionar tanto en raíz (/)
 * como bajo subpath en producción (/Ingeniebros3D/).
 */
export function assetUrl(path) {
  if (!path) return ''
  const str = String(path)
  if (/^(data:|blob:|https?:\/\/|\/\/)/i.test(str)) return str
  if (APP_BASE_URL !== '/' && str.startsWith(APP_BASE_URL)) return str
  const clean = str.replace(/^\/+/, '')
  return `${APP_BASE_URL}${clean}`
}
