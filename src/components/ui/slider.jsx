import { cn } from '@/lib/utils'

function Slider({ value, min = 0, max = 100, step = 1, onValueChange, className, ...props }) {
  return (
    <input
      type="range"
      data-slot="slider"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onValueChange?.(Number(e.target.value))}
      className={cn('w-full cursor-pointer accent-amber-500', className)}
      {...props}
    />
  )
}

export { Slider }
