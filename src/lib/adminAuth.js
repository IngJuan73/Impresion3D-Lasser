const ADMIN_SESSION_KEY = 'ingeniebros3d_admin_session_v1'
const AUTH_SALT = 'ing3d_admin_auth_v1::'
const SESSION_TTL_MS = 24 * 60 * 60 * 1000 // 24 horas

// Hash SHA-256 de `${AUTH_SALT}${usuarioNormalizado}::${contraseña}`
// Permite sobrescribirse opcionalmente con VITE_ADMIN_AUTH_HASH en variables de entorno.
const EXPECTED_AUTH_HASH = String(
  import.meta.env.VITE_ADMIN_AUTH_HASH ||
    '5542dbee486f6d15d8d0a3a5118348a92c5bcf24b4722220585d47ca914e8cc6',
)
  .trim()
  .toLowerCase()

function sha256Fallback(ascii) {
  const rightRotate = (value, amount) => (value >>> amount) | (value << (32 - amount))
  const mathPow = Math.pow
  const maxWord = mathPow(2, 32)
  let result = ''

  const words = []
  const bytes = new TextEncoder().encode(ascii)
  const asciiBitLength = bytes.length * 8

  const hash = []
  const k = []
  let primeCounter = 0
  const isComposite = {}
  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (let i = 0; i < 313; i += candidate) {
        isComposite[i] = candidate
      }
      hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0
      k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0
    }
  }

  const padded = new Uint8Array(bytes.length + 1)
  padded.set(bytes)
  padded[bytes.length] = 0x80

  const totalLen = Math.ceil((padded.length + 8) / 64) * 64
  const buf = new Uint8Array(totalLen)
  buf.set(padded)

  for (let i = 0; i < buf.length; i += 4) {
    words.push(
      ((buf[i] << 24) | (buf[i + 1] << 16) | (buf[i + 2] << 8) | buf[i + 3]) >>> 0,
    )
  }
  words[words.length - 2] = Math.floor(asciiBitLength / maxWord)
  words[words.length - 1] = asciiBitLength >>> 0

  for (let j = 0; j < words.length; ) {
    const w = words.slice(j, (j += 16))
    const oldHash = hash.slice(0)

    for (let i = 0; i < 64; i++) {
      const w15 = w[i - 15]
      const w2 = w[i - 2]

      const a = hash[0]
      const e = hash[4]
      const temp1 =
        hash[7] +
        (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & hash[5]) ^ (~e & hash[6])) +
        k[i] +
        (w[i] =
          i < 16
            ? w[i]
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
              0)
      const temp2 =
        (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]))

      hash.unshift((temp1 + temp2) | 0)
      hash[4] = (hash[4] + temp1) | 0
      hash.pop()
    }

    for (let i = 0; i < 8; i++) {
      hash[i] = (hash[i] + oldHash[i]) | 0
    }
  }

  for (let i = 0; i < 8; i++) {
    for (let j = 3; j + 1; j--) {
      const b = (hash[i] >> (j * 8)) & 255
      result += (b < 16 ? '0' : '') + b.toString(16)
    }
  }
  return result
}

async function sha256Hex(message) {
  try {
    if (typeof window !== 'undefined' && window.crypto?.subtle) {
      const data = new TextEncoder().encode(message)
      const hashBuffer = await window.crypto.subtle.digest('SHA-256', data)
      const hashArray = Array.from(new Uint8Array(hashBuffer))
      return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('')
    }
  } catch {
    // Fallback para entornos HTTP sin crypto.subtle
  }
  return sha256Fallback(message)
}

function timingSafeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) {
    return false
  }
  let diff = 0
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }
  return diff === 0
}

export async function verifyAdminCredentials(username, password) {
  const normalizedUser = String(username || '')
    .trim()
    .toLowerCase()
  const rawPassword = String(password || '')
  if (!normalizedUser || !rawPassword) return false

  const digest = await sha256Hex(`${AUTH_SALT}${normalizedUser}::${rawPassword}`)
  return timingSafeEqual(digest, EXPECTED_AUTH_HASH)
}

export function getAdminSession() {
  if (typeof window === 'undefined') return null
  const storages = [window.sessionStorage, window.localStorage]
  for (const storage of storages) {
    try {
      const raw = storage.getItem(ADMIN_SESSION_KEY)
      if (!raw) continue
      const parsed = JSON.parse(raw)
      if (
        parsed &&
        typeof parsed === 'object' &&
        timingSafeEqual(String(parsed.token || ''), EXPECTED_AUTH_HASH) &&
        Number(parsed.expiresAt) > Date.now()
      ) {
        return {
          username: String(parsed.username || 'ingenierojuan'),
          expiresAt: Number(parsed.expiresAt),
        }
      }
      storage.removeItem(ADMIN_SESSION_KEY)
    } catch {
      // Ignorar errores de almacenamiento
    }
  }
  return null
}

export function saveAdminSession(username, remember = true) {
  if (typeof window === 'undefined') return null
  const session = {
    username: String(username || 'ingenierojuan').trim().toLowerCase(),
    token: EXPECTED_AUTH_HASH,
    expiresAt: Date.now() + SESSION_TTL_MS,
  }
  try {
    window.sessionStorage.removeItem(ADMIN_SESSION_KEY)
    window.localStorage.removeItem(ADMIN_SESSION_KEY)
    const targetStorage = remember ? window.localStorage : window.sessionStorage
    targetStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session))
  } catch {
    // Ignorar cuota de almacenamiento
  }
  return { username: session.username, expiresAt: session.expiresAt }
}

export function clearAdminSession() {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.removeItem(ADMIN_SESSION_KEY)
    window.localStorage.removeItem(ADMIN_SESSION_KEY)
  } catch {
    // Ignorar
  }
}
