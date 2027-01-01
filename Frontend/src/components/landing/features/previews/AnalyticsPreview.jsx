import { useEffect, useState } from 'react'
import { usePrefersReducedMotion } from '../../motion'

const WEEKLY_DATA = [
  { day: 'Mon', value: 42 },
  { day: 'Tue', value: 58 },
  { day: 'Wed', value: 49 },
  { day: 'Thu', value: 76 },
  { day: 'Fri', value: 64 },
  { day: 'Sat', value: 92 },
  { day: 'Sun', value: 71 },
]

function useAnimatedValue(target, active, reducedMotion) {
  const [display, setDisplay] = useState(reducedMotion ? target : 0)

  useEffect(() => {
    if (!active) return undefined
    if (reducedMotion) {
      return undefined
    }

    let frameId = null
    const duration = 650
    const start = performance.now()

    const tick = (now) => {
      const elapsed = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - elapsed, 3)
      setDisplay(Math.round(target * eased))
      if (elapsed < 1) {
        frameId = window.requestAnimationFrame(tick)
      }
    }

    frameId = window.requestAnimationFrame(tick)
    return () => {
      if (frameId !== null) window.cancelAnimationFrame(frameId)
    }
  }, [active, reducedMotion, target])

  return reducedMotion || !active ? target : display
}

/**
 * Lightweight SVG analytics preview with one-shot count-up triggered only when slide is active.
 */
function AnalyticsPreview({ isActive = false }) {
  const reducedMotion = usePrefersReducedMotion()
  const revenue = useAnimatedValue(24850, isActive, reducedMotion)
  const products = useAnimatedValue(248, isActive, reducedMotion)
  const sales = useAnimatedValue(36, isActive, reducedMotion)

  return (
    <div
      data-no-swipe
      className="flex h-full flex-col rounded-md border border-border bg-surface p-4 text-foreground"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <p className="text-[13px] font-semibold text-foreground">Business overview</p>
          <p className="text-[11px] text-muted-foreground">Sample preview metrics</p>
        </div>
        <span className="rounded-sm bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
          Last 7 days
        </span>
      </div>

      {/* KPI cards */}
      <div className="mb-4 grid grid-cols-3 gap-2">
        <div className="rounded-sm border border-border bg-canvas px-2.5 py-2">
          <span className="block text-[10px] text-muted-foreground">Total revenue</span>
          <span className="text-[15px] font-semibold tabular-nums text-foreground">
            ₹{revenue.toLocaleString('en-IN')}
          </span>
        </div>
        <div className="rounded-sm border border-border bg-canvas px-2.5 py-2">
          <span className="block text-[10px] text-muted-foreground">Total products</span>
          <span className="text-[15px] font-semibold tabular-nums text-foreground">{products}</span>
        </div>
        <div className="rounded-sm border border-border bg-canvas px-2.5 py-2">
          <span className="block text-[10px] text-muted-foreground">Today&apos;s sales</span>
          <span className="text-[15px] font-semibold tabular-nums text-foreground">{sales}</span>
        </div>
      </div>

      {/* Pure CSS/SVG weekly bar chart (zero chart library bundle overhead) */}
      <div className="flex flex-1 flex-col justify-end rounded-sm border border-border bg-canvas/50 p-3">
        <p className="mb-3 text-[11px] font-medium text-muted-foreground">Weekly sales activity</p>
        <div
          className="flex h-28 items-end justify-between gap-2"
          role="img"
          aria-label="Sample weekly sales bar chart showing highest activity on Saturday"
        >
          {WEEKLY_DATA.map((bar) => (
            <div key={bar.day} className="flex flex-1 flex-col items-center gap-1.5">
              <div className="flex h-24 w-full items-end">
                <div
                  className="w-full rounded-t-sm bg-primary/85 transition-transform duration-300 origin-bottom"
                  style={{
                    height: `${bar.value}%`,
                    transform: isActive || reducedMotion ? 'scaleY(1)' : 'scaleY(0.15)',
                  }}
                />
              </div>
              <span className="text-[10px] text-muted-foreground">{bar.day}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export { AnalyticsPreview }
