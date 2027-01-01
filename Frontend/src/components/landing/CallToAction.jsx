import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui'
import { Reveal } from './motion'

/**
 * Distinctive deep emerald closing CTA with subtle aligned grid and restrained glow.
 */
function CallToAction() {
  return (
    <section
      aria-labelledby="cta-heading"
      className="ei-cta-surface relative overflow-hidden border-b border-white/10 py-16 text-white sm:py-20 lg:py-24"
    >
      <div className="relative z-10 mx-auto flex max-w-3xl flex-col items-center px-4 text-center sm:px-6 lg:px-8">
        <Reveal>
          <h2
            id="cta-heading"
            className="ei-display-heading text-[30px] font-bold leading-[1.15] tracking-[-0.025em] text-white sm:text-[40px]"
          >
            Your store. Under control.
          </h2>
        </Reveal>

        <Reveal delay={40}>
          <p className="mt-3.5 max-w-xl text-[15px] leading-relaxed text-white/80 sm:text-[17px]">
            Spend less time managing your inventory and more time running your business.
          </p>
        </Reveal>

        <Reveal
          delay={80}
          className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center"
        >
          <Button
            asChild
            size="lg"
            className="group w-full bg-white text-[#0f4c36] hover:bg-white/92 active:translate-y-px sm:w-auto"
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
            className="w-full border-white/30 bg-white/5 text-white hover:bg-white/12 hover:text-white active:translate-y-px sm:w-auto"
          >
            <Link to="/login">Log in</Link>
          </Button>
        </Reveal>
      </div>
    </section>
  )
}

export { CallToAction }
