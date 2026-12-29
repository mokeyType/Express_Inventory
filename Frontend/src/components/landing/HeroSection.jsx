import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui'
import { HERO_DELAYS, InteractiveProductPreview, MotionBackground } from './motion'

/**
 * Centered light-mode hero section pairing clear, grounded copy with the primary product preview.
 */
function HeroSection() {
  return (
    <section className="relative overflow-x-clip border-b border-border bg-surface">
      <MotionBackground variant="hero" />

      <div className="relative z-10 mx-auto flex max-w-6xl flex-col items-center px-4 pb-16 pt-14 text-center sm:px-6 sm:pt-20 lg:px-8 lg:pb-24 lg:pt-24">
        <p
          className="ei-hero-enter text-[13px] font-medium text-primary"
          style={{
            '--hero-delay': `${HERO_DELAYS.eyebrow}ms`,
            '--hero-offset': '10px',
            '--hero-duration': '460ms',
          }}
        >
          Inventory management for small businesses
        </p>

        <h1
          className="ei-hero-enter mt-4 max-w-3xl text-[34px] font-semibold leading-[1.12] tracking-[-0.03em] text-foreground sm:text-[46px] lg:text-[54px]"
          style={{
            '--hero-delay': `${HERO_DELAYS.headline}ms`,
            '--hero-offset': '16px',
            '--hero-duration': '560ms',
          }}
        >
          Less time managing stock.
          <br className="hidden sm:block" /> More time growing your business.
        </h1>

        <p
          className="ei-hero-enter mt-5 max-w-xl text-[15px] leading-[1.6] text-muted-foreground sm:text-[17px]"
          style={{
            '--hero-delay': `${HERO_DELAYS.description}ms`,
            '--hero-offset': '14px',
            '--hero-duration': '520ms',
          }}
        >
          Manage your products, record sales and understand your business performance — all from
          one simple workspace.
        </p>

        <div
          className="ei-hero-enter mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center"
          style={{
            '--hero-delay': `${HERO_DELAYS.actions}ms`,
            '--hero-offset': '12px',
            '--hero-duration': '480ms',
          }}
        >
          <Button
            asChild
            size="lg"
            className="group w-full shadow-[0_1px_2px_rgba(23,107,77,0.2)] hover:shadow-[0_4px_12px_rgba(23,107,77,0.22)] active:translate-y-px sm:w-auto"
          >
            <Link to="/register">
              <span>Get started</span>
              <ArrowRight className="ei-cta-arrow h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="lg"
            className="w-full active:translate-y-px sm:w-auto"
          >
            <a href="#features">Explore features</a>
          </Button>
        </div>

        <div
          className="ei-hero-enter mt-12 w-full max-w-5xl text-left lg:mt-14"
          style={{
            '--hero-delay': `${HERO_DELAYS.preview}ms`,
            '--hero-offset': '22px',
            '--hero-scale-start': '0.985',
            '--hero-duration': '640ms',
          }}
        >
          <InteractiveProductPreview
            src="/screenshots/dashboard-preview.webp"
            alt="ExpressInventory Overview dashboard showing revenue chart, key sales metrics, and low stock alerts"
            caption="ExpressInventory — Overview"
            featureLabel="Overview dashboard preview"
            eager
          />
        </div>
      </div>
    </section>
  )
}

export { HeroSection }
