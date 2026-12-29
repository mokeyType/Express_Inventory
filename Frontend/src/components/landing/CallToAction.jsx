import { Link } from 'react-router-dom'
import { Button } from '@/components/ui'
import { MotionBackground, Reveal } from './motion'

/**
 * Clean, understated closing call to action with a restrained ambient backdrop.
 */
function CallToAction() {
  return (
    <section
      aria-labelledby="cta-heading"
      className="relative overflow-hidden border-b border-border bg-canvas py-16 sm:py-20 lg:py-24"
    >
      <MotionBackground variant="cta" />

      <div className="relative z-10 mx-auto flex max-w-3xl flex-col items-center px-4 text-center sm:px-6 lg:px-8">
        <Reveal>
          <h2
            id="cta-heading"
            className="text-[28px] font-semibold leading-[1.2] tracking-[-0.02em] text-foreground sm:text-[36px]"
          >
            Your store. Under control.
          </h2>
        </Reveal>

        <Reveal delay={70}>
          <p className="mt-3 text-[15px] text-muted-foreground sm:text-[16px]">
            Start managing your products and sales with ExpressInventory.
          </p>
        </Reveal>

        <Reveal
          delay={140}
          className="mt-7 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center"
        >
          <Button
            asChild
            size="lg"
            className="w-full shadow-[0_1px_2px_rgba(23,107,77,0.2)] hover:shadow-[0_4px_12px_rgba(23,107,77,0.22)] active:translate-y-px sm:w-auto"
          >
            <Link to="/register">Get started</Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="lg"
            className="w-full bg-surface active:translate-y-px sm:w-auto"
          >
            <Link to="/login">Log in</Link>
          </Button>
        </Reveal>
      </div>
    </section>
  )
}

export { CallToAction }
