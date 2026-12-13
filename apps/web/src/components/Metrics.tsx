import { animate, useReducedMotion } from 'motion/react'
import { useEffect, useRef } from 'react'
import { num, cn } from '@/lib/utils'
import { Hint } from './Data'
import type { LucideIcon } from 'lucide-react'
export function Count({ value, down = false }: { value: number; down?: boolean }) {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || reduce) return
    const animation = animate(down ? value : 0, down ? 0 : value, {
      duration: 0.65,
      ease: 'easeOut',
      onUpdate: (v) => {
        el.textContent = num(Math.round(v))
      },
      onComplete: () => {
        el.textContent = num(down ? 0 : value)
      },
    })
    return () => animation.stop()
  }, [reduce, value, down])
  return (
    <span className="tabular-nums" ref={ref}>
      {num(down ? 0 : value)}
    </span>
  )
}
export type Metric = [string, number, string, LucideIcon, string, string?]
export function Metrics({ items, layout }: { items: Metric[]; layout: string }) {
  return (
    <div className={cn('grid gap-2 sm:gap-3', layout)}>
      {items.map(([label, value, unit, Icon, hint, color = 'text-signal'], i) => (
        <div
          key={i}
          className="min-w-0 rounded-xl border bg-gradient-to-b from-muted/60 to-background p-3 sm:p-4"
        >
          <div className="between">
            <Icon size={19} className={color} />
            <Hint text={hint} />
          </div>
          <div className="text-xs text-muted-foreground mt-2 font-semibold">{label}</div>
          <div className="mt-1">
            <b className="text-xl sm:text-2xl tracking-tight">
              <Count value={value} />
            </b>{' '}
            <span className="text-[11px] text-muted-foreground">{unit}</span>
          </div>
        </div>
      ))}
    </div>
  )
}
