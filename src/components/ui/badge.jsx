import { cn } from '@/lib/utils'

const BADGE_VARIANTS = {
  default: 'border-amber-400/30 bg-amber-400/12 text-amber-300',
  secondary: 'border-white/[0.08] bg-secondary/90 text-slate-300',
  outline: 'border-border bg-transparent text-slate-300',
  success: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300',
  destructive: 'border-rose-500/30 bg-rose-500/15 text-rose-300',
  info: 'border-sky-500/30 bg-sky-500/15 text-sky-300',
  mono: 'border-white/[0.08] bg-slate-950/90 font-mono text-amber-400',
}

function Badge({ className, variant = 'default', ...props }) {
  return (
    <span
      data-slot="badge"
      className={cn(
        'inline-flex w-fit shrink-0 items-center justify-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap transition-colors',
        BADGE_VARIANTS[variant] || BADGE_VARIANTS.default,
        className,
      )}
      {...props}
    />
  )
}

export { Badge }
