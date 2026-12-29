import { BarChart3, Package, ShoppingCart } from 'lucide-react'
import { Reveal } from './motion'

const coreFeatures = [
  {
    icon: Package,
    title: 'Inventory management',
    description:
      'Organize products, manage stock quantities and identify items that are running low.',
  },
  {
    icon: ShoppingCart,
    title: 'Sales management',
    description:
      'Record sales, select multiple products and manage quantities through a dedicated sales workspace.',
  },
  {
    icon: BarChart3,
    title: 'Business analytics',
    description:
      'Review recorded sales revenue, monitor sales performance and understand business activity.',
  },
]

/**
 * Three-column overview of ExpressInventory's real, implemented capabilities.
 */
function FeaturesSection() {
  return (
    <section
      id="features"
      aria-labelledby="features-heading"
      className="scroll-mt-16 border-b border-border bg-canvas py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2
            id="features-heading"
            className="text-[26px] font-semibold leading-[1.2] tracking-[-0.02em] text-foreground sm:text-[32px]"
          >
            Everything you need to manage your store.
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
            Practical tools designed for everyday inventory tracking, recording sales and reviewing
            store activity.
          </p>
        </Reveal>

        <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3 lg:gap-10">
          {coreFeatures.map((feature, index) => {
            const Icon = feature.icon
            return (
              <Reveal key={feature.title} delay={index * 90} className="h-full">
                <div className="ei-feature-card -m-4 flex h-[calc(100%+2rem)] cursor-default flex-col gap-3 rounded-md border border-transparent p-4">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-primary-subtle/70 text-primary">
                    <Icon
                      className="ei-feature-icon h-5 w-5"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  </span>
                  <h3 className="text-[17px] font-semibold text-foreground">
                    {feature.title}
                  </h3>
                  <p className="text-[14px] leading-[1.6] text-muted-foreground">
                    {feature.description}
                  </p>
                </div>
              </Reveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export { FeaturesSection }
