import { useEffect, useRef, useState } from 'react'
import { motion, useMotionValue } from 'motion/react'
import { Check, ChevronLeft, ChevronRight, MousePointerClick } from 'lucide-react'
import { cn } from '@/lib/utils'
import { usePrefersReducedMotion } from '../motion'

// Official React Bits Carousel gesture & spring constants (JS + Tailwind adaptation)
const DRAG_BUFFER = 50
const VELOCITY_THRESHOLD = 500
const SPRING_OPTIONS = { type: 'spring', stiffness: 300, damping: 30 }

function isInteractiveTarget(target) {
  if (!(target instanceof Element)) return false
  return Boolean(target.closest('button, input, textarea, select, a, [data-no-swipe]'))
}

/**
 * Adapted React Bits Carousel using motion/react spring transitions, touch/pointer drag,
 * arrows, dot indicators, and keyboard support.
 * Manual navigation only (no autoplay). Disables drag when interacting with preview controls
 * or when prefers-reduced-motion is active.
 */
function FeatureCarousel({ slides, activeIndex, onChange, renderPreview }) {
  const reducedMotion = usePrefersReducedMotion()
  const containerRef = useRef(null)
  const [containerWidth, setContainerWidth] = useState(0)
  const [dragBlocked, setDragBlocked] = useState(false)
  const x = useMotionValue(0)

  useEffect(() => {
    const node = containerRef.current
    if (!node) return undefined

    const updateWidth = () => {
      setContainerWidth(node.getBoundingClientRect().width)
    }
    updateWidth()

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', updateWidth)
      return () => window.removeEventListener('resize', updateWidth)
    }

    const observer = new ResizeObserver(updateWidth)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const effectiveWidth = containerWidth || 1
  const canDrag = !reducedMotion && !dragBlocked && containerWidth > 0

  const handleDragEnd = (_, info) => {
    const { offset, velocity } = info
    if (offset.x < -DRAG_BUFFER || velocity.x < -VELOCITY_THRESHOLD) {
      if (activeIndex < slides.length - 1) onChange(activeIndex + 1)
    } else if (offset.x > DRAG_BUFFER || velocity.x > VELOCITY_THRESHOLD) {
      if (activeIndex > 0) onChange(activeIndex - 1)
    }
  }

  const handlePrev = () => {
    onChange((activeIndex - 1 + slides.length) % slides.length)
  }

  const handleNext = () => {
    onChange((activeIndex + 1) % slides.length)
  }

  const handleKeyDown = (event) => {
    if (isInteractiveTarget(event.target)) return
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      handleNext()
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      handlePrev()
    }
  }

  return (
    <div
      className="flex flex-col gap-5"
      onKeyDown={handleKeyDown}
      role="region"
      aria-roledescription="carousel"
      aria-label="ExpressInventory feature previews"
    >
      {/* Carousel viewport */}
      <div
        ref={containerRef}
        className="w-full overflow-hidden rounded-lg border border-border bg-surface shadow-sm"
        onPointerDownCapture={(e) => {
          setDragBlocked(isInteractiveTarget(e.target))
        }}
        onPointerUpCapture={() => {
          if (dragBlocked) setDragBlocked(false)
        }}
        onPointerCancelCapture={() => {
          if (dragBlocked) setDragBlocked(false)
        }}
      >
        <motion.div
          className={cn(
            'flex items-stretch',
            canDrag && 'cursor-grab active:cursor-grabbing',
          )}
          drag={canDrag ? 'x' : false}
          dragConstraints={{
            left: -effectiveWidth * (slides.length - 1),
            right: 0,
          }}
          dragElastic={0.14}
          dragMomentum={false}
          style={{
            x: containerWidth > 0 ? x : undefined,
            width: containerWidth > 0 ? `${containerWidth * slides.length}px` : `${slides.length * 100}%`,
          }}
          animate={
            containerWidth > 0
              ? { x: -activeIndex * containerWidth }
              : undefined
          }
          transition={reducedMotion ? { duration: 0 } : SPRING_OPTIONS}
          onDragEnd={handleDragEnd}
        >
          {slides.map((slide, index) => {
            const isActive = index === activeIndex
            return (
              <div
                key={slide.id}
                id={`feature-panel-${slide.id}`}
                role="tabpanel"
                aria-labelledby={`feature-tab-${slide.id}`}
                aria-hidden={!isActive}
                style={{
                  width: containerWidth > 0 ? `${containerWidth}px` : `${100 / slides.length}%`,
                }}
                className="shrink-0 p-5 sm:p-7 lg:p-8"
              >
                <div className="grid min-h-[420px] grid-cols-1 items-stretch gap-6 lg:min-h-[380px] lg:grid-cols-12 lg:gap-8">
                  {/* Left column: feature info */}
                  <div className="flex flex-col justify-center lg:col-span-5">
                    <span className="inline-flex w-fit items-center rounded-sm bg-primary-subtle px-2.5 py-1 text-[11px] font-semibold tracking-[0.04em] text-primary">
                      {slide.eyebrow}
                    </span>
                    <h3 className="mt-3 text-[22px] font-semibold leading-[1.25] tracking-[-0.015em] text-foreground sm:text-[26px]">
                      {slide.title}
                    </h3>
                    <p className="mt-2.5 text-[14px] leading-[1.6] text-muted-foreground sm:text-[15px]">
                      {slide.description}
                    </p>

                    <ul className="mt-5 flex flex-col gap-2">
                      {slide.capabilities.map((cap) => (
                        <li
                          key={cap}
                          className="flex items-start gap-2 text-[13px] leading-snug text-foreground"
                        >
                          <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-primary">
                            <Check className="h-2.5 w-2.5" strokeWidth={2.75} aria-hidden="true" />
                          </span>
                          <span>{cap}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Right column: interactive isolated preview */}
                  <div className="flex min-h-[320px] flex-col gap-1.5 lg:col-span-7 lg:min-h-0">
                    <div className="flex items-center justify-end gap-1.5 px-1 text-[11px] font-medium text-muted-foreground">
                      <MousePointerClick className="h-3 w-3 text-primary" aria-hidden="true" />
                      <span>Try the interactive preview</span>
                    </div>
                    <div className="flex-1 rounded-md border border-border/60 bg-canvas/70 p-2 sm:p-3">
                      {renderPreview(slide, isActive)}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </motion.div>
      </div>

      {/* Synchronized arrows & indicator dots */}
      <div className="flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={handlePrev}
          aria-label="Previous feature slide"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface text-foreground transition-colors hover:border-border-strong hover:bg-surface-subtle ei-focus-ring"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-2" role="group" aria-label="Slide indicators">
          {slides.map((slide, index) => {
            const isActive = index === activeIndex
            return (
              <button
                key={slide.id}
                type="button"
                onClick={() => onChange(index)}
                aria-label={`Go to ${slide.tabLabel} slide`}
                aria-current={isActive ? 'true' : undefined}
                className={cn(
                  'h-2 rounded-full transition-all duration-200 ei-focus-ring',
                  isActive ? 'w-6 bg-primary' : 'w-2 bg-border-strong hover:bg-muted-foreground',
                )}
              />
            )
          })}
        </div>

        <button
          type="button"
          onClick={handleNext}
          aria-label="Next feature slide"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface text-foreground transition-colors hover:border-border-strong hover:bg-surface-subtle ei-focus-ring"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

export { FeatureCarousel }
