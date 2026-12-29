import { Link } from 'react-router-dom'
import { Button } from '@/components/ui'

/**
 * Clean, understated closing call to action.
 */
function CallToAction() {
  return (
    <section
      aria-labelledby="cta-heading"
      className="border-b border-border bg-canvas py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto flex max-w-3xl flex-col items-center px-4 text-center sm:px-6 lg:px-8">
        <h2
          id="cta-heading"
          className="text-[28px] font-semibold leading-[1.2] tracking-[-0.02em] text-foreground sm:text-[36px]"
        >
          Your store. Under control.
        </h2>
        <p className="mt-3 text-[15px] text-muted-foreground sm:text-[16px]">
          Start managing your products and sales with ExpressInventory.
        </p>

        <div className="mt-7 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
          <Button asChild size="lg" className="w-full sm:w-auto">
            <Link to="/register">Get started</Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="w-full sm:w-auto">
            <Link to="/login">Log in</Link>
          </Button>
        </div>
      </div>
    </section>
  )
}

export { CallToAction }
