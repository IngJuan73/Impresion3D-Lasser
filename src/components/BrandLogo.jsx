import { useId } from 'react'

/**
 * Emblema minimalista oficial de Ingeniebros 3D:
 * Marco de impresora 3D + cabezal/extrusor láser construyendo un cubo isométrico 3D
 * en paleta obsidiana, acero plata cepillado y oro láser.
 */
export default function BrandLogo({ className = 'h-10 w-10' }) {
  const uid = useId().replace(/:/g, '')
  const bgId = `ib3d-bg-${uid}`
  const goldId = `ib3d-gold-${uid}`
  const silverId = `ib3d-silver-${uid}`

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Logo Ingeniebros 3D"
    >
      <defs>
        <linearGradient id={bgId} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#172033" />
          <stop offset="100%" stopColor="#090d16" />
        </linearGradient>
        <linearGradient id={goldId} x1="16" y1="10" x2="48" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="50%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#ea580c" />
        </linearGradient>
        <linearGradient id={silverId} x1="14" y1="12" x2="50" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="55%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#94a3b8" />
        </linearGradient>
      </defs>

      {/* Base redondeada obsidiana con borde metálico sutil */}
      <rect x="2" y="2" width="60" height="60" rx="15" fill={`url(#${bgId})`} />
      <rect
        x="2.75"
        y="2.75"
        width="58.5"
        height="58.5"
        rx="14.25"
        stroke={`url(#${goldId})`}
        strokeOpacity="0.48"
        strokeWidth="1.5"
      />

      {/* Marco minimalista de impresora 3D (pórtico + cama) */}
      <path
        d="M15 48V18C15 15.7909 16.7909 14 19 14H45C47.2091 14 49 15.7909 49 18V48"
        stroke={`url(#${silverId})`}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeOpacity="0.9"
      />
      {/* Cama de impresión */}
      <path
        d="M12 49.5H52"
        stroke={`url(#${silverId})`}
        strokeWidth="2.75"
        strokeLinecap="round"
      />

      {/* Riel superior y cabezal extrusor / láser */}
      <path
        d="M16.5 21H47.5"
        stroke="#64748b"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <rect x="26.5" y="16.5" width="11" height="7" rx="2" fill={`url(#${goldId})`} />
      <path d="M29.5 23.5H34.5L32 27.5L29.5 23.5Z" fill="#fde68a" />

      {/* Haz de precisión láser / filamento */}
      <path
        d="M32 28.2V31"
        stroke="#fde68a"
        strokeWidth="1.6"
        strokeLinecap="round"
      />

      {/* Cubo isométrico 3D siendo impreso */}
      <path
        d="M32 30.8L41 35.6L32 40.4L23 35.6L32 30.8Z"
        fill={`url(#${goldId})`}
      />
      <path
        d="M23 35.6L32 40.4V48.5L23 43.8V35.6Z"
        fill="#cbd5e1"
      />
      <path
        d="M41 35.6L32 40.4V48.5L41 43.8V35.6Z"
        fill="#64748b"
      />
    </svg>
  )
}
