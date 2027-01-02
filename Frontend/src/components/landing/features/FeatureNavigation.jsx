import { useEffect, useRef } from 'react'
import { motion } from 'motion/react'
import { cn } from '@/lib/utils'
import { usePrefersReducedMotion } from '../motion'

/**
 * Responsive horizontal feature navigation tabs with animated active indicator.
 * Auto-scrolls the active tab into view within its own container (never scrolls the page vertically).
 */
function FeatureNavigation({ slides, activeIndex, onSelect }) {
  const reducedMotion = usePrefersReducedMotion()
  const scrollRef = useRef(null)
  const tabRefs = useRef([])

  useEffect(() => {
    const container = scrollRef.current
    const activeTab = tabRefs.current[activeIndex]
    if (!container || !activeTab) return

    const tabLeft = activeTab.offsetLeft
    const tabRight = tabLeft + activeTab.offsetWidth
    const viewLeft = container.scrollLeft
    const viewRight = viewLeft + container.clientWidth

    if (tabLeft < viewLeft) {
      container.scrollTo({ left: Math.max(0, tabLeft - 12), behavior: reducedMotion ? 'auto' : 'smooth' })
    } else if (tabRight > viewRight) {
      container.scrollTo({
        left: tabRight - container.clientWidth + 12,
        behavior: reducedMotion ? 'auto' : 'smooth',
      })
    }
  }, [activeIndex, reducedMotion])

  const handleKeyDown = (event, index) => {
    let next = null
    if (event.key === 'ArrowRight') next = (index + 1) % slides.length
    else if (event.key === 'ArrowLeft') next = (index - 1 + slides.length) % slides.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = slides.length - 1

    if (next !== null) {
      event.preventDefault()
      onSelect(next)
      tabRefs.current[next]?.focus({ preventScroll: true })
    }
  }

  return (
    <div
      ref={scrollRef}
      className="mx-auto flex w-full max-w-full justify-start overflow-x-auto pb-1 sm:justify-center [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      <div
        role="tablist"
        aria-label="ExpressInventory feature categories"
        className="inline-flex min-w-max items-center gap-1 rounded-lg border border-border bg-surface p-1.5 shadow-sm"
      >
        {slides.map((slide, index) => {
          const Icon = slide.icon
          const isActive = index === activeIndex
          return (
            <button
              key={slide.id}
              ref={(el) => {
                tabRefs.current[index] = el
              }}
              id={`feature-tab-${slide.id}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`feature-panel-${slide.id}`}
              tabIndex={isActive ? 0 : -1}
              onClick={() => onSelect(index)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className={cn(
                'relative inline-flex h-10 shrink-0 items-center gap-2 rounded-md px-3.5 text-[13.5px] transition-colors ei-focus-ring',
                isActive
                  ? 'font-semibold text-primary'
                  : 'font-medium text-muted-foreground hover:bg-surface-subtle/70 hover:text-foreground',
              )}
            >
              {isActive && (
                <motion.span
                  layoutId={reducedMotion ? undefined : 'ei-feature-tab-pill'}
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  className="absolute inset-0 rounded-md border border-primary/30 bg-primary-subtle shadow-[0_1px_2px_rgba(16,110,190,0.14)]"
                  aria-hidden="true"
                />
              )}
              <Icon className="relative z-10 h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="relative z-10 whitespace-nowrap">{slide.tabLabel}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export { FeatureNavigation }
