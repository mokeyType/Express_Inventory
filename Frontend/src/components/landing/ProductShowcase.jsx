import { InteractiveProductPreview, MotionBackground, Reveal } from './motion'
import { cn } from '@/lib/utils'

const showcaseItems = [
  {
    title: "Know what's in stock.",
    description:
      'Organize your products, update stock quantities and identify items that need attention. Search by name, filter by category and spot low-stock or out-of-stock products quickly.',
    src: '/screenshots/products-preview.png',
    alt: 'ExpressInventory Products page displaying searchable inventory table and stock status badges',
    caption: 'ExpressInventory — Products',
    featureLabel: 'Products & inventory preview',
  },
  {
    title: 'Record sales without the extra steps.',
    description:
      'Find products, adjust quantities and complete a sale from a single workspace. Review totals live and keep stock quantities aligned when each sale is recorded.',
    src: '/screenshots/sales-preview.png',
    alt: 'ExpressInventory New sale POS workspace with searchable product catalog and current sale panel',
    caption: 'ExpressInventory — New sale',
    featureLabel: 'Sales workspace preview',
  },
  {
    title: 'Understand how your business is performing.',
    description:
      'Review recorded sales revenue, track daily activity and monitor low-stock alerts across the date range you choose — with full transaction history when you need details.',
    src: '/screenshots/dashboard-preview.png',
    alt: 'ExpressInventory Overview dashboard displaying recorded revenue chart and recent sales history',
    caption: 'ExpressInventory — Overview',
    featureLabel: 'Dashboard & analytics preview',
  },
]

/**
 * Alternating product showcase highlighting the actual redesigned Products, Sales, and Dashboard screens.
 */
function ProductShowcase() {
  return (
    <section
      aria-label="Product showcase"
      className="ei-landing-section-subtle relative overflow-x-clip border-b border-border/70 py-16 sm:py-20 lg:py-24"
    >
      <MotionBackground variant="showcase" />
      <div className="relative z-10 mx-auto flex max-w-6xl flex-col gap-16 px-4 sm:px-6 lg:gap-24 lg:px-8">
        {showcaseItems.map((item, index) => {
          const reverse = index % 2 === 1

          return (
            <div
              key={item.title}
              className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12"
            >
              <Reveal
                direction={reverse ? 'right' : 'left'}
                duration={540}
                className={cn(
                  'flex flex-col gap-3 lg:col-span-5',
                  reverse && 'lg:order-2',
                )}
              >
                <h2 className="text-[24px] font-semibold leading-[1.25] tracking-[-0.02em] text-foreground sm:text-[28px]">
                  {item.title}
                </h2>
                <p className="text-[15px] leading-[1.65] text-muted-foreground">
                  {item.description}
                </p>
              </Reveal>

              <Reveal
                direction={reverse ? 'left' : 'right'}
                delay={90}
                duration={600}
                className={cn('lg:col-span-7', reverse && 'lg:order-1')}
              >
                <InteractiveProductPreview
                  src={item.src}
                  alt={item.alt}
                  caption={item.caption}
                  featureLabel={item.featureLabel}
                />
              </Reveal>
            </div>
          )
        })}
      </div>
    </section>
  )
}

export { ProductShowcase }
