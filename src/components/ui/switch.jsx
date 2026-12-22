import { cn } from '@/lib/utils'

function Switch({ checked = false, onCheckedChange, disabled = false, className, id, ...props }) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={Boolean(checked)}
      disabled={disabled}
      data-slot="switch"
      data-state={checked ? 'checked' : 'unchecked'}
      onClick={() => !disabled && onCheckedChange?.(!checked)}
      className={cn(
        'peer inline-flex h-5.5 w-10 shrink-0 cursor-pointer items-center rounded-full border border-transparent p-0.5 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
        checked ? 'bg-amber-500 shadow-inner' : 'bg-slate-700/90',
        className,
      )}
      {...props}
    >
      <span
        data-slot="switch-thumb"
        className={cn(
          'pointer-events-none block h-4 w-4 rounded-full bg-white shadow-md transition-transform',
          checked ? 'translate-x-[18px] bg-slate-950' : 'translate-x-0 bg-slate-200',
        )}
      />
    </button>
  )
}

export { Switch }
