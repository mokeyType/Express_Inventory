import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui'
import { HeroCart3D } from './hero3d/HeroCart3D'
import { BlurText, HERO_DELAYS, InteractiveProductPreview, MotionBackground } from './motion'

/**
 * Bold Blue (#106EBE) + Bright Mint (#0FFCBE) + White hero section.
 * Preserves existing typography scale, layout, BlurText entrance, and dashboard preview frame,
 * paired with a lazy-loaded interactive 3D shopping cart asset (with static WebP fallback).
 */
function HeroSection() {
  return (
    <section className="ei-landing-hero-surface relative overflow-x-clip border-b border-white/15 text-white">
      <MotionBackground variant="hero" />

      <div className="relative z-10 mx-auto flex max-w-7xl flex-col items-center px-4 pb-16 pt-12 sm:px-6 sm:pt-16 lg:px-8 lg:pb-24 lg:pt-20">
        {/* Top Hero Band: existing copy/CTAs paired cleanly with the 4-model 3D constellation */}
        <div className="grid w-full grid-cols-1 items-center gap-10 lg:grid-cols-[0.94fr_1.06fr] lg:gap-8">
          <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
            <p
              className="ei-hero-enter inline-flex items-center rounded-full border border-[#0ffcbe]/40 bg-[#0ffcbe]/12 px-3.5 py-1 text-[12px] font-semibold text-[#0ffcbe]"
              style={{
                '--hero-delay': `${HERO_DELAYS.eyebrow}ms`,
                '--hero-offset': '8px',
                '--hero-duration': '320ms',
              }}
            >
              Inventory management for small businesses
            </p>

            <h1 className="ei-display-heading mt-5 max-w-2xl text-balance text-[32px] font-bold leading-[1.14] tracking-[-0.03em] sm:text-[44px] lg:text-[52px]">
              <span className="block text-white">
                <BlurText text="Less time managing stock." delay={40} />
              </span>
              <span className="mt-1 block text-[#0ffcbe]">
                <BlurText text="More time growing your business." delay={130} />
              </span>
            </h1>

            <p
              className="ei-hero-enter mt-5 max-w-xl text-balance text-[15px] leading-[1.6] text-[#eaf4fc]/90 sm:text-[17px]"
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
                className="group w-full bg-[#0ffcbe] font-semibold text-[#0b1523] shadow-[0_4px_14px_rgba(11,21,35,0.22)] transition-all hover:bg-[#0be3aa] hover:shadow-[0_6px_20px_rgba(15,252,190,0.28)] active:translate-y-px sm:w-auto"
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
                className="w-full border-white/40 bg-transparent text-white transition-all hover:bg-white/12 hover:text-white active:translate-y-px sm:w-auto"
              >
                <a href="#features">Explore features</a>
              </Button>
            </div>
          </div>

          {/* Single 3D shopping cart visual (lazy interactive WebGL on desktop, WebP fallback on mobile/reduced-motion) */}
          <div
            className="ei-hero-enter flex w-full items-center justify-center lg:justify-end"
            style={{
              '--hero-delay': `${HERO_DELAYS.actions}ms`,
              '--hero-offset': '14px',
              '--hero-duration': '420ms',
            }}
          >
            <HeroCart3D />
          </div>
        </div>

        {/* Dashboard preview (actual screenshot unchanged, separated with crisp frame & subtle mint/blue glow) */}
        <div
          className="ei-hero-enter mt-12 w-full max-w-5xl rounded-lg p-1 text-left ring-1 ring-[#0ffcbe]/25 shadow-[0_24px_60px_rgba(11,21,35,0.34)] lg:mt-14"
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
