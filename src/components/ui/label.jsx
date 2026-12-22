import { cn } from '@/lib/utils'

function Label({ className, ...props }) {
  return (
    <label
      data-slot="label"
      className={cn(
        'block text-xs font-semibold leading-none text-slate-300 peer-disabled:cursor-not-allowed peer-disabled:opacity-70',
        className,
      )}
      {...props}
    />
  )
}

export { Label }
