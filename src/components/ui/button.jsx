import { cn } from '@/lib/utils'

const VARIANT_CLASSES = {
  default:
    'btn-laser font-extrabold text-primary-foreground',
  secondary:
    'border border-white/[0.1] bg-secondary/90 text-secondary-foreground hover:bg-accent hover:text-white',
  outline:
    'border border-border bg-background/60 text-slate-200 hover:bg-accent/80 hover:text-white hover:border-white/20',
  ghost:
    'text-slate-300 hover:bg-white/[0.06] hover:text-white',
  destructive:
    'border border-rose-500/30 bg-rose-500/12 text-rose-300 hover:bg-rose-500/22 hover:text-rose-200',
  success:
    'border border-emerald-500/35 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 hover:text-emerald-200',
  successSolid:
    'border border-emerald-400/40 bg-emerald-500 text-slate-950 font-extrabold shadow-lg shadow-emerald-500/20 hover:bg-emerald-400',
  amberSoft:
    'border border-amber-500/35 bg-amber-500/12 text-amber-300 hover:bg-amber-500/22',
}

const SIZE_CLASSES = {
  default: 'h-10 px-4 py-2 text-sm rounded-xl',
  sm: 'h-8 px-3 py-1.5 text-xs rounded-xl',
  xs: 'h-7 px-2.5 py-1 text-[11px] rounded-lg',
  lg: 'h-11 px-5 py-2.5 text-sm rounded-xl',
  icon: 'h-9 w-9 p-0 rounded-xl',
  'icon-sm': 'h-8 w-8 p-0 rounded-lg',
}

function Button({
  className,
  variant = 'default',
  size = 'default',
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      data-slot="button"
      className={cn(
        'inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 font-semibold whitespace-nowrap transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0',
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.default,
        SIZE_CLASSES[size] || SIZE_CLASSES.default,
        className,
      )}
      {...props}
    />
  )
}

export { Button }
