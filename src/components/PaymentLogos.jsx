export function SpeiLogo({ className = 'h-5', dark = false }) {
  return (
    <svg
      viewBox="0 0 92 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="SPEI"
    >
      <rect
        x="0.75"
        y="0.75"
        width="90.5"
        height="26.5"
        rx="6"
        fill={dark ? '#0f172a' : '#f0f9ff'}
        stroke={dark ? '#38bdf8' : '#0284c7'}
        strokeWidth="1.5"
      />
      {/* Flechas de transferencia electrónica */}
      <path
        d="M9 11.5H19.5M19.5 11.5L16.5 8.5M19.5 11.5L16.5 14.5"
        stroke="#0ea5e9"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M21 17.5H10.5M10.5 17.5L13.5 14.5M10.5 17.5L13.5 20.5"
        stroke={dark ? '#38bdf8' : '#0369a1'}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text
        x="27"
        y="19.5"
        fill={dark ? '#f8fafc' : '#0c4a6e'}
        fontFamily="Inter, system-ui, sans-serif"
        fontSize="15.5"
        fontWeight="900"
        fontStyle="italic"
        letterSpacing="0.8"
      >
        SPEI
      </text>
      <text
        x="73"
        y="11"
        fill={dark ? '#7dd3fc' : '#0284c7'}
        fontFamily="Inter, system-ui, sans-serif"
        fontSize="7"
        fontWeight="800"
      >
        ®
      </text>
    </svg>
  )
}

export function ScotiabankLogo({ bankName = 'Scotiabank', className = 'h-5', dark = false }) {
  const isScotia = /scotia/i.test(String(bankName || ''))
  return (
    <span className="inline-flex items-center gap-1.5">
      <svg
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        {/* Emblema rojo Scotiabank (S + globo estilizado) */}
        <circle cx="14" cy="14" r="12.5" fill="#ec111a" />
        <circle cx="14" cy="14" r="7.4" stroke="#ffffff" strokeWidth="1.5" strokeOpacity="0.92" />
        <ellipse cx="14" cy="14" rx="3.4" ry="7.4" stroke="#ffffff" strokeWidth="1.35" strokeOpacity="0.9" />
        <path d="M6.8 14H21.2" stroke="#ffffff" strokeWidth="1.35" strokeOpacity="0.9" />
        <path
          d="M17.2 8.2C14.8 6.8 10.6 7.4 10.6 10.3C10.6 13.1 17.5 12.6 17.5 16.4C17.5 19.3 13.4 20.6 10.2 19.1"
          stroke="#ffffff"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
      <span
        className={`font-display text-xs font-extrabold tracking-tight ${
          dark ? 'text-white' : isScotia ? 'text-[#c8102e]' : 'text-slate-900'
        }`}
      >
        {bankName || 'Scotiabank'}
      </span>
    </span>
  )
}

export function MercadoPagoLogo({ className = 'h-7', dark = false }) {
  return (
    <span className="inline-flex items-center gap-2">
      <svg
        viewBox="0 0 42 30"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-label="Mercado Pago"
      >
        {/* Óvalo azul oficial Mercado Pago + apretón de manos estilizado */}
        <rect x="1" y="2" width="40" height="26" rx="13" fill="#009ee3" />
        <rect
          x="2.2"
          y="3.2"
          width="37.6"
          height="23.6"
          rx="11.8"
          stroke="#ffffff"
          strokeWidth="1.4"
          strokeOpacity="0.92"
        />
        <path
          d="M9.5 15.2L14.2 11.4C15.5 10.4 17.4 10.6 18.6 11.7L20.4 13.3C21.2 14 22.4 14 23.2 13.3L25 11.7C26.2 10.6 28.1 10.4 29.4 11.4L32.5 14"
          stroke="#ffffff"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M12.5 17.2L17.4 20.4C19.4 21.7 22.6 21.7 24.6 20.4L29.5 17.2"
          stroke="#ffffff"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M16.5 16.5L19.2 18.4M20.2 15.6L22.6 17.3M23.5 14.8L25.4 16.2"
          stroke="#ffffff"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
      <span className="inline-flex flex-col leading-none text-left">
        <span
          className={`font-display text-[11px] font-extrabold tracking-tight ${
            dark ? 'text-white' : 'text-[#002d62]'
          }`}
        >
          mercado
        </span>
        <span
          className={`font-display text-[12px] font-black tracking-tight ${
            dark ? 'text-[#5dd0ff]' : 'text-[#009ee3]'
          }`}
        >
          pago
        </span>
      </span>
    </span>
  )
}

export function VisaBadge({ className = 'h-5' }) {
  return (
    <svg
      viewBox="0 0 46 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Visa"
    >
      <rect x="0.75" y="0.75" width="44.5" height="22.5" rx="4.5" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.2" />
      <text
        x="23"
        y="16.5"
        textAnchor="middle"
        fill="#1a1f71"
        fontFamily="Inter, system-ui, sans-serif"
        fontSize="12"
        fontWeight="900"
        fontStyle="italic"
        letterSpacing="0.5"
      >
        VISA
      </text>
      <path d="M8 7.5H12.5L10.8 10H8V7.5Z" fill="#f7b600" />
    </svg>
  )
}

export function MastercardBadge({ className = 'h-5' }) {
  return (
    <svg
      viewBox="0 0 42 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Mastercard"
    >
      <rect x="0.75" y="0.75" width="40.5" height="22.5" rx="4.5" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.2" />
      <circle cx="16.5" cy="12" r="6.5" fill="#eb001b" />
      <circle cx="25.5" cy="12" r="6.5" fill="#f79e1b" />
      <path
        d="M21 7.1A6.5 6.5 0 0 1 21 16.9A6.5 6.5 0 0 1 21 7.1Z"
        fill="#ff5f00"
      />
    </svg>
  )
}

export function OxxoBadge({ className = 'h-5' }) {
  return (
    <svg
      viewBox="0 0 48 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="OXXO"
    >
      <rect x="0.75" y="0.75" width="46.5" height="22.5" rx="4.5" fill="#e30613" stroke="#b91c1c" strokeWidth="1.2" />
      <rect x="2.5" y="3" width="43" height="2.4" rx="1" fill="#ffd100" />
      <rect x="2.5" y="18.6" width="43" height="2.4" rx="1" fill="#ffd100" />
      <text
        x="24"
        y="15.7"
        textAnchor="middle"
        fill="#ffffff"
        fontFamily="Inter, system-ui, sans-serif"
        fontSize="10.5"
        fontWeight="900"
        letterSpacing="0.6"
      >
        OXXO
      </text>
    </svg>
  )
}

export function MercadoPagoMethodsRow({ size = 'sm' }) {
  const hClass = size === 'md' ? 'h-6' : 'h-5'
  return (
    <div className="flex flex-wrap items-center justify-center gap-1.5">
      <VisaBadge className={hClass} />
      <MastercardBadge className={hClass} />
      <OxxoBadge className={hClass} />
    </div>
  )
}
