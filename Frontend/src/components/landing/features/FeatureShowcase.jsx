import { useCallback, useEffect, useState } from 'react'
import { Reveal } from '../motion'
import { usePrefersReducedMotion } from '../motion'
import { FEATURE_SLIDES } from './featureData'
import { FeatureNavigation } from './FeatureNavigation'
import { FeatureCarousel } from './FeatureCarousel'
import { InventoryPreview } from './previews/InventoryPreview'
import { SalesPreview } from './previews/SalesPreview'
import { PaymentPreview } from './previews/PaymentPreview'
import { AnalyticsPreview } from './previews/AnalyticsPreview'
import { SecurityPreview } from './previews/SecurityPreview'
import { GuidedTourPreview } from './previews/GuidedTourPreview'

const AUTOPLAY_INTERVAL_MS = 5000

/**
 * Full-width interactive landing page feature showcase powered by React Bits Carousel.
 * Auto-advances every 5s when idle, and pauses on hover, focus, interaction, or reduced motion.
 */
function FeatureShowcase() {
  const reducedMotion = usePrefersReducedMotion()
  const [activeIndex, setActiveIndex] = useState(0)
  const [samplePaymentAmount, setSamplePaymentAmount] = useState(480)
  const [paused, setPaused] = useState(false)

  const handleSelectSlide = useCallback((nextIndexOrUpdater) => {
    setActiveIndex(nextIndexOrUpdater)
  }, [])

  const handleProceedToPayment = useCallback((total) => {
    if (typeof total === 'number' && total > 0) {
      setSamplePaymentAmount(total)
    }
    const paymentSlideIdx = FEATURE_SLIDES.findIndex((s) => s.id === 'payments')
    if (paymentSlideIdx >= 0) {
      setActiveIndex(paymentSlideIdx)
    }
  }, [])

  // Auto-advance when idle (resets timer whenever activeIndex changes manually or automatically)
  useEffect(() => {
    if (reducedMotion || paused) return undefined

    const timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return
      }
      setActiveIndex((prev) => (prev + 1) % FEATURE_SLIDES.length)
    }, AUTOPLAY_INTERVAL_MS)

    return () => window.clearInterval(timer)
  }, [activeIndex, paused, reducedMotion])

  const renderPreview = useCallback(
    (slide, isActive) => {
      switch (slide.id) {
        case 'inventory':
          return <InventoryPreview />
        case 'sales':
          return <SalesPreview onProceedToPayment={handleProceedToPayment} />
        case 'payments':
          return <PaymentPreview sampleAmount={samplePaymentAmount} />
        case 'analytics':
          return <AnalyticsPreview isActive={isActive} />
        case 'security':
          return <SecurityPreview />
        case 'guided-tour':
          return <GuidedTourPreview />
        default:
          return null
      }
    },
    [handleProceedToPayment, samplePaymentAmount],
  )

  return (
    <section
      id="features"
      aria-labelledby="features-heading"
      className="ei-landing-section-soft scroll-mt-16 border-b border-border/70 py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-8 px-4 sm:px-6 lg:gap-10 lg:px-10 xl:px-14">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.08em] text-primary">
            Built for your business
          </span>
          <h2
            id="features-heading"
            className="ei-display-heading mt-2 text-[28px] font-bold leading-[1.2] tracking-[-0.02em] text-foreground sm:text-[36px]"
          >
            Everything your store needs.
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground sm:text-[16px]">
            Powerful tools. One seamless workspace.
          </p>
        </Reveal>

        <Reveal delay={60} className="flex flex-col gap-6">
          <FeatureNavigation
            slides={FEATURE_SLIDES}
            activeIndex={activeIndex}
            onSelect={handleSelectSlide}
          />

          <div
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocusCapture={() => setPaused(true)}
            onBlurCapture={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) {
                setPaused(false)
              }
            }}
          >
            <FeatureCarousel
              slides={FEATURE_SLIDES}
              activeIndex={activeIndex}
              onChange={handleSelectSlide}
              renderPreview={renderPreview}
            />
          </div>
        </Reveal>
      </div>
    </section>
  )
}

export { FeatureShowcase }
