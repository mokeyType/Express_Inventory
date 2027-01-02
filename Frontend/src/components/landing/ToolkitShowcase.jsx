import { Reveal } from './motion'
import { AssetCard3D } from './hero3d/AssetCard3D'

const TOOLKIT_ASSETS = [
  {
    id: 'qr-scanner',
    title: 'QR Scanner',
    description: 'Generate amount-specific UPI QR codes ready for instant scanning at checkout.',
    alt: '3D handheld QR scanner with mint scan beam and floating QR code card',
    fallbackSrc: '/assets/qr-scanner-3d.webp',
  },
  {
    id: 'stocks',
    title: 'Stocks',
    description: 'Track available and reserved inventory cleanly across every product.',
    alt: '3D stacked retail inventory boxes on a minimalist pallet',
    fallbackSrc: '/assets/stocks-3d.webp',
  },
  {
    id: 'analytics',
    title: 'Analytics',
    description: 'Understand daily revenue, sales volume, and low-stock trends at a glance.',
    alt: '3D ascending blue and mint analytics bar chart with trend arrow',
    fallbackSrc: '/assets/analytics-3d.webp',
  },
]

/**
 * Titled 3D visual showcase matching the Hero shopping cart's Blue/Mint/White aesthetic.
 */
function ToolkitShowcase() {
  return (
    <section
      aria-labelledby="toolkit-heading"
      className="ei-landing-section-subtle border-b border-border/70 py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.08em] text-primary">
            Visual toolkit
          </span>
          <h2
            id="toolkit-heading"
            className="ei-display-heading mt-2 text-[26px] font-bold leading-[1.2] tracking-[-0.02em] text-foreground sm:text-[34px]"
          >
            Designed for everyday retail workflows.
          </h2>
          <p className="mt-2.5 text-[15px] leading-relaxed text-muted-foreground">
            Interactive tools built around payments, stock control, and store insights.
          </p>
        </Reveal>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3 lg:mt-12">
          {TOOLKIT_ASSETS.map((item, index) => (
            <Reveal
              key={item.id}
              delay={index * 60}
              className="group flex flex-col overflow-hidden rounded-xl border border-border bg-surface p-4 shadow-[0_6px_22px_rgba(16,110,190,0.06)] transition-colors hover:border-primary/40 dark:shadow-none"
            >
              <AssetCard3D
                variant={item.id}
                fallbackSrc={item.fallbackSrc}
                alt={item.alt}
              />
              <div className="mt-4 flex flex-col gap-1.5 px-1 pb-1">
                <h3 className="ei-display-heading text-[18px] font-bold tracking-[-0.015em] text-foreground">
                  {item.title}
                </h3>
                <p className="text-[13.5px] leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}

export { ToolkitShowcase }
