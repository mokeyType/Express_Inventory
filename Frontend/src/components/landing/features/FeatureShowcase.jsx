import { useCallback, useState } from 'react'
import { Reveal } from '../motion'
import { FEATURE_SLIDES } from './featureData'
import { FeatureNavigation } from './FeatureNavigation'
import { FeatureCarousel } from './FeatureCarousel'
import { InventoryPreview } from './previews/InventoryPreview'
import { SalesPreview } from './previews/SalesPreview'
import { PaymentPreview } from './previews/PaymentPreview'
import { AnalyticsPreview } from './previews/AnalyticsPreview'
import { SecurityPreview } from './previews/SecurityPreview'
import { GuidedTourPreview } from './previews/GuidedTourPreview'

/**
 * Interactive landing page feature showcase powered by React Bits Carousel (motion/react).
 * All previews run on strictly isolated frontend mock data with zero backend requests.
 */
function FeatureShowcase() {
  const [activeIndex, setActiveIndex] = useState(0)
  const [samplePaymentAmount, setSamplePaymentAmount] = useState(480)

  const handleProceedToPayment = useCallback((total) => {
    if (typeof total === 'number' && total > 0) {
      setSamplePaymentAmount(total)
    }
    const paymentSlideIdx = FEATURE_SLIDES.findIndex((s) => s.id === 'payments')
    if (paymentSlideIdx >= 0) {
      setActiveIndex(paymentSlideIdx)
    }
  }, [])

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
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 sm:px-6 lg:gap-10 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.08em] text-primary">
            Built for your business
          </span>
          <h2
            id="features-heading"
            className="mt-2 text-[28px] font-semibold leading-[1.2] tracking-[-0.02em] text-foreground sm:text-[34px]"
          >
            Everything your store needs.
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
            Powerful tools. One seamless workspace.
          </p>
        </Reveal>

        <Reveal delay={80} className="flex flex-col gap-5">
          <FeatureNavigation
            slides={FEATURE_SLIDES}
            activeIndex={activeIndex}
            onSelect={setActiveIndex}
          />

          <FeatureCarousel
            slides={FEATURE_SLIDES}
            activeIndex={activeIndex}
            onChange={setActiveIndex}
            renderPreview={renderPreview}
          />
        </Reveal>
      </div>
    </section>
  )
}

export { FeatureShowcase }
