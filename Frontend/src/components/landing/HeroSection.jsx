import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui'
import { BlurText, HERO_DELAYS, InteractiveProductPreview, MotionBackground } from './motion'

/**
 * Hero section with Plus Jakarta Sans display heading, two-tone emerald emphasis,
 * fast one-shot BlurText entrance, and illustrative floating dashboard cards.
 */
function HeroSection() {
  return (
    <section className="relative overflow-x-clip border-b border-border/70">
      <MotionBackground variant="hero" />

      <div className="relative z-10 mx-auto flex max-w-6xl flex-col items-center px-4 pb-16 pt-12 text-center sm:px-6 sm:pt-18 lg:px-8 lg:pb-24 lg:pt-22">
        <p
          className="ei-hero-enter inline-flex items-center rounded-full border border-primary/20 bg-primary-subtle/80 px-3 py-1 text-[12px] font-medium text-primary"
          style={{
            '--hero-delay': `${HERO_DELAYS.eyebrow}ms`,
            '--hero-offset': '8px',
            '--hero-duration': '320ms',
          }}
        >
          Inventory management for small businesses
        </p>

        <h1 className="ei-display-heading mt-5 max-w-3xl text-balance text-[32px] font-bold leading-[1.14] tracking-[-0.03em] sm:text-[46px] lg:text-[54px]">
          <span className="block text-foreground">
            <BlurText text="Less time managing stock." delay={40} />
          </span>
          <span className="mt-1 block text-primary">
            <BlurText text="More time growing your business." delay={130} />
          </span>
        </h1>

        <p
          className="ei-hero-enter mt-5 max-w-2xl text-balance text-[15px] leading-[1.6] text-muted-foreground sm:text-[17px]"
          style={{
            '--hero-delay': `${HERO_DELAYS.description}ms`,
            '--hero-offset': '10px',
            '--hero-duration': '340ms',
          }}
        >
          Manage your inventory, record sales, accept payments and understand your business
          performance — all from one simple workspace.
        </p>

        <div
          className="ei-hero-enter mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center"
          style={{
            '--hero-delay': `${HERO_DELAYS.actions}ms`,
            '--hero-offset': '10px',
            '--hero-duration': '340ms',
          }}
        >
          <Button
            asChild
            size="lg"
            className="group w-full shadow-[0_1px_2px_rgba(23,107,77,0.2)] transition-all hover:shadow-[0_6px_16px_rgba(23,107,77,0.24)] active:translate-y-px sm:w-auto"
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
            className="w-full bg-surface transition-all hover:bg-surface-subtle active:translate-y-px sm:w-auto"
          >
            <a href="#features">Explore features</a>
          </Button>
        </div>

        {/* Dashboard preview */}
        <div
          className="ei-hero-enter mt-12 w-full max-w-5xl text-left lg:mt-14"
          style={{
            '--hero-delay': `${HERO_DELAYS.preview}ms`,
            '--hero-offset': '16px',
            '--hero-scale-start': '0.99',
            '--hero-duration': '420ms',
          }}
        >
          <InteractiveProductPreview
            src="/screenshots/dashboard-preview.png"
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
