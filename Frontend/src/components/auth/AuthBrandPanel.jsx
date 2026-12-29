import { CheckCircle2 } from 'lucide-react'
import { ProductPreview } from '@/components/landing/ProductPreview'

const productBenefits = [
  'Manage products and inventory',
  'Record sales efficiently',
  'Monitor business performance',
]

/**
 * Right-side desktop branding panel displaying grounded product benefits
 * and the honest Phase 6 ProductPreview frame (zero fake numbers or live data).
 */
function AuthBrandPanel() {
  return (
    <aside
      aria-label="ExpressInventory overview"
      className="hidden border-l border-border bg-primary-subtle/55 lg:flex lg:flex-col lg:justify-center lg:px-12 lg:py-12 xl:px-16"
    >
      <div className="mx-auto flex w-full max-w-xl flex-col gap-8">
        <div className="flex flex-col gap-2.5">
          <h2 className="text-[30px] font-semibold leading-[1.18] tracking-[-0.025em] text-foreground xl:text-[34px]">
            Your business.
            <br />
            Better organized.
          </h2>
          <p className="max-w-md text-[15px] leading-[1.6] text-muted-foreground">
            Manage inventory, record sales and understand your business from one simple workspace.
          </p>
        </div>

        <ProductPreview
          src="/screenshots/dashboard-preview.webp"
          alt="ExpressInventory Overview dashboard preview"
          caption="ExpressInventory — Overview"
          featureLabel="Overview dashboard preview"
        />

        <ul className="flex flex-col gap-2.5">
          {productBenefits.map((benefit) => (
            <li
              key={benefit}
              className="flex items-center gap-2.5 text-[14px] text-foreground"
            >
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-primary"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>{benefit}</span>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  )
}

export { AuthBrandPanel }
