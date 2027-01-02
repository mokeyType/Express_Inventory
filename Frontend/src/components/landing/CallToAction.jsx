import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui'
import { Reveal } from './motion'

/**
 * Dominant Blue (#106EBE) closing CTA with Bright Mint (#0FFCBE) highlight and primary action.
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
            Your store.{' '}
            <span className="text-[#0ffcbe]">Under control.</span>
          </h2>
        </Reveal>

        <Reveal delay={40}>
          <p className="mt-3.5 max-w-xl text-[15px] leading-relaxed text-[#eaf4fc]/90 sm:text-[17px]">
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
            className="group w-full bg-[#0ffcbe] font-semibold text-[#0b1523] shadow-[0_4px_14px_rgba(11,21,35,0.22)] hover:bg-[#0be3aa] active:translate-y-px sm:w-auto"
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
            className="w-full border-white/40 bg-transparent text-white hover:bg-white/12 hover:text-white active:translate-y-px sm:w-auto"
          >
            <Link to="/login">Log in</Link>
          </Button>
        </Reveal>
      </div>
    </section>
  )
}

export { CallToAction }
