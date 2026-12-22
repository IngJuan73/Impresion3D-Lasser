import { cn } from '@/lib/utils'

function Tabs({ className, ...props }) {
  return <div data-slot="tabs" className={cn('flex flex-col gap-2', className)} {...props} />
}

function TabsList({ className, ...props }) {
  return (
    <div
      role="tablist"
      data-slot="tabs-list"
      className={cn(
        'inline-flex items-center gap-1 rounded-2xl border border-white/[0.08] bg-slate-900/85 p-1 shadow-inner',
        className,
      )}
      {...props}
    />
  )
}

function TabsTrigger({ active = false, className, ...props }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      data-slot="tabs-trigger"
      data-state={active ? 'active' : 'inactive'}
      className={cn(
        'inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold whitespace-nowrap transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring',
        active
          ? 'btn-laser'
          : 'text-slate-300 hover:bg-white/[0.06] hover:text-white',
        className,
      )}
      {...props}
    />
  )
}

export { Tabs, TabsList, TabsTrigger }
