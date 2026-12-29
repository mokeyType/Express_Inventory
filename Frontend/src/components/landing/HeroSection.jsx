import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui'
import { ProductPreview } from './ProductPreview'

/**
 * Centered light-mode hero section pairing clear, grounded copy with the primary product preview.
 */
function HeroSection() {
  return (
    <section className="border-b border-border bg-surface">
      <div className="mx-auto flex max-w-6xl flex-col items-center px-4 pb-16 pt-14 text-center sm:px-6 sm:pt-20 lg:px-8 lg:pb-24 lg:pt-24">
        <p className="text-[13px] font-medium text-primary">
          Inventory management for small businesses
        </p>

        <h1 className="mt-4 max-w-3xl text-[34px] font-semibold leading-[1.12] tracking-[-0.03em] text-foreground sm:text-[46px] lg:text-[54px]">
          Less time managing stock.
          <br className="hidden sm:block" /> More time growing your business.
        </h1>

        <p className="mt-5 max-w-xl text-[15px] leading-[1.6] text-muted-foreground sm:text-[17px]">
          Manage your products, record sales and understand your business performance — all from
          one simple workspace.
        </p>

        <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
          <Button asChild size="lg" className="w-full sm:w-auto">
            <Link to="/register">
              <span>Get started</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="w-full sm:w-auto">
            <a href="#features">Explore features</a>
          </Button>
        </div>

        <div className="mt-12 w-full max-w-5xl text-left lg:mt-14">
          <ProductPreview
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
