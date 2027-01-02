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
      className="hidden border-l border-white/15 bg-[#106ebe] text-white dark:bg-[#0d5da3] lg:flex lg:flex-col lg:justify-center lg:px-12 lg:py-12 xl:px-16"
    >
      <div className="mx-auto flex w-full max-w-xl flex-col gap-8">
        <div className="flex flex-col gap-2.5">
          <h2 className="text-[30px] font-semibold leading-[1.18] tracking-[-0.025em] text-white xl:text-[34px]">
            Your business.
            <br />
            <span className="text-[#0ffcbe]">Better organized.</span>
          </h2>
          <p className="max-w-md text-[15px] leading-[1.6] text-[#eaf4fc]/90">
            Manage inventory, record sales and understand your business from one simple workspace.
          </p>
        </div>

        <div className="rounded-lg p-1 ring-1 ring-[#0ffcbe]/25 shadow-[0_20px_50px_rgba(11,21,35,0.3)]">
          <ProductPreview
            src="/screenshots/dashboard-preview.png"
            alt="ExpressInventory Overview dashboard preview"
            caption="ExpressInventory — Overview"
            featureLabel="Overview dashboard preview"
          />
        </div>

        <ul className="flex flex-col gap-2.5">
          {productBenefits.map((benefit) => (
            <li
              key={benefit}
              className="flex items-center gap-2.5 text-[14px] text-white"
            >
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-[#0ffcbe]"
                strokeWidth={2.2}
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
