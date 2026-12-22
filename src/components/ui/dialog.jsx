import { useEffect } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

function Dialog({ open, onOpenChange, children }) {
  useEffect(() => {
    if (!open) return
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onOpenChange?.(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onOpenChange])

  if (!open) return null

  return (
    <div
      data-slot="dialog-overlay"
      onClick={() => onOpenChange?.(false)}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/82 p-4 backdrop-blur-md"
    >
      {children}
    </div>
  )
}

function DialogContent({ className, accentClass, onClose, children, ...props }) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      data-slot="dialog-content"
      onClick={(e) => e.stopPropagation()}
      className={cn(
        'studio-card animate-fade-up relative w-full max-w-lg overflow-hidden rounded-2xl',
        className,
      )}
      {...props}
    >
      {accentClass && <div className={cn('h-1 w-full', accentClass)} />}
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="absolute top-4 right-4 rounded-lg p-1.5 text-slate-400 transition hover:bg-white/[0.08] hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      )}
      {children}
    </div>
  )
}

function DialogHeader({ className, ...props }) {
  return (
    <div
      data-slot="dialog-header"
      className={cn('flex flex-col gap-1 border-b border-white/[0.08] px-5 py-4 pr-12', className)}
      {...props}
    />
  )
}

function DialogTitle({ className, ...props }) {
  return (
    <h2
      data-slot="dialog-title"
      className={cn('font-display text-base font-extrabold text-white', className)}
      {...props}
    />
  )
}

function DialogDescription({ className, ...props }) {
  return (
    <p
      data-slot="dialog-description"
      className={cn('text-xs text-muted-foreground', className)}
      {...props}
    />
  )
}

function DialogFooter({ className, ...props }) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn('flex items-center justify-end gap-2.5 border-t border-white/[0.08] pt-4', className)}
      {...props}
    />
  )
}

export {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
}
