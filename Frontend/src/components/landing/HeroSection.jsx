import { Link } from 'react-router-dom'
import { AlertTriangle, ArrowRight, CheckCircle2, Receipt } from 'lucide-react'
import { Button } from '@/components/ui'
import { BlurText, HERO_DELAYS, InteractiveProductPreview, MotionBackground } from './motion'

const HERO_FLOATING_CARDS = [
  {
    id: 'payment',
    icon: CheckCircle2,
    iconClass: 'bg-success-subtle text-success',
    title: 'Payment completed',
    subtitle: '₹480 · UPI (sample)',
    position: '-left-4 top-10 xl:-left-10 xl:top-14',
    delay: 280,
  },
  {
    id: 'low-stock',
    icon: AlertTriangle,
    iconClass: 'bg-warning-subtle text-warning',
    title: 'Low stock alert',
    subtitle: 'Wheat Flour · 4 remaining',
    position: '-right-4 top-1/3 xl:-right-10',
    delay: 350,
  },
  {
    id: 'sale',
    icon: Receipt,
    iconClass: 'bg-primary-subtle text-primary',
    title: 'Sale recorded',
    subtitle: 'Inventory updated',
    position: 'bottom-8 -left-4 xl:-left-8',
    delay: 420,
  },
]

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

        {/* Dashboard preview with illustrative floating status cards */}
        <div
          className="ei-hero-enter relative mt-12 w-full max-w-5xl text-left lg:mt-14"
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

          {/* Desktop floating cards (staggered entrance only, no continuous bouncing) */}
          {HERO_FLOATING_CARDS.map((card) => {
            const Icon = card.icon
            return (
              <div
                key={card.id}
                aria-hidden="true"
                style={{
                  '--hero-delay': `${card.delay}ms`,
                  '--hero-offset': '12px',
                  '--hero-duration': '360ms',
                }}
                className={`ei-hero-enter pointer-events-none absolute z-20 hidden w-[210px] items-center gap-2.5 rounded-md border border-border bg-surface/95 px-3 py-2.5 shadow-dialog backdrop-blur-sm lg:flex ${card.position}`}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-sm ${card.iconClass}`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[12px] font-semibold text-foreground">
                    {card.title}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground tabular-nums">
                    {card.subtitle}
                  </p>
                </div>
              </div>
            )
          })}

          {/* Mobile / tablet compact sample highlights row (prevents overlap/overflow) */}
          <div
            aria-label="Illustrative dashboard highlights"
            className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3 lg:hidden"
          >
            {HERO_FLOATING_CARDS.map((card) => {
              const Icon = card.icon
              return (
                <div
                  key={card.id}
                  className="flex items-center gap-2.5 rounded-md border border-border bg-surface px-3 py-2"
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-sm ${card.iconClass}`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[12px] font-semibold text-foreground">
                      {card.title}
                    </p>
                    <p className="truncate text-[11px] text-muted-foreground tabular-nums">
                      {card.subtitle}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}

export { HeroSection }
