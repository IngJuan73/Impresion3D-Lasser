import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * Componente Select estilo shadcn/ui con popover oscuro flotante,
 * cierre con Escape/clic exterior, indicador Check y soporte de punto de color opcional.
 */
function Select({
  value,
  onValueChange,
  options = [],
  placeholder = 'Seleccionar...',
  className,
  triggerClassName,
  size = 'default', // 'default' | 'sm' | 'pill'
  disabled = false,
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)

  const selectedOption = options.find((opt) => opt.value === value) || null

  useEffect(() => {
    if (!open) return
    const handlePointerDown = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false)
      }
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  const sizeStyles = {
    default: 'h-10 rounded-xl px-3.5 text-sm',
    sm: 'h-9 rounded-xl px-3 text-xs font-semibold',
    pill: 'h-7 rounded-full px-3 text-xs font-semibold',
  }

  return (
    <div ref={rootRef} data-slot="select" className={cn('relative', className)}>
      <button
        type="button"
        role="combobox"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        className={cn(
          'studio-input flex w-full cursor-pointer items-center justify-between gap-2 text-left transition disabled:cursor-not-allowed disabled:opacity-50',
          sizeStyles[size] || sizeStyles.default,
          open && 'border-amber-500/70 ring-2 ring-amber-500/20',
          triggerClassName,
        )}
      >
        <span className="flex min-w-0 items-center gap-2 truncate">
          {selectedOption?.dotClass && (
            <span className={cn('h-2 w-2 shrink-0 rounded-full', selectedOption.dotClass)} />
          )}
          <span className={cn('truncate', !selectedOption && 'text-slate-500')}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>
        <ChevronDown
          className={cn(
            'h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-150',
            open && 'rotate-180 text-amber-400',
          )}
        />
      </button>

      {open && (
        <div
          role="listbox"
          data-slot="select-content"
          className="animate-fade-up absolute right-0 left-0 z-50 mt-1.5 max-h-64 min-w-[180px] overflow-y-auto rounded-xl border border-white/[0.12] bg-[#0b1120]/98 p-1 shadow-2xl shadow-black/70 backdrop-blur-xl"
        >
          {options.length === 0 ? (
            <p className="px-3 py-2 text-xs text-slate-500">Sin opciones disponibles</p>
          ) : (
            options.map((opt) => {
              const isSelected = opt.value === value
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onValueChange?.(opt.value)
                    setOpen(false)
                  }}
                  className={cn(
                    'flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition',
                    isSelected
                      ? 'bg-amber-500/15 font-bold text-amber-200'
                      : 'text-slate-200 hover:bg-white/[0.06] hover:text-white',
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2 truncate">
                    {opt.dotClass && (
                      <span className={cn('h-2 w-2 shrink-0 rounded-full', opt.dotClass)} />
                    )}
                    <span className="truncate">{opt.label}</span>
                  </span>
                  {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-amber-400" />}
                </button>
              )
            })
          )}
        </div>
      )}
    </div>
  )
}

export { Select }
