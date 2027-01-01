import { ArrowDown, ArrowRight, BarChart3, Package, QrCode, ShoppingCart } from 'lucide-react'
import { Reveal } from './motion'

const WORKFLOW_STAGES = [
  {
    step: '01',
    icon: Package,
    title: 'Manage Stock',
    description: 'Add products, manage prices and track available stock.',
    mini: (
      <div className="flex items-center justify-between rounded-sm border border-border bg-canvas px-2.5 py-1.5 text-[11px]">
        <span className="font-medium text-foreground">Basmati Rice</span>
        <span className="font-semibold text-success tabular-nums">48 in stock</span>
      </div>
    ),
  },
  {
    step: '02',
    icon: ShoppingCart,
    title: 'Create a Sale',
    description: 'Select products, adjust quantities and automatically calculate the bill.',
    mini: (
      <div className="flex items-center justify-between rounded-sm border border-border bg-canvas px-2.5 py-1.5 text-[11px]">
        <span className="text-muted-foreground">3 items</span>
        <span className="font-semibold text-foreground tabular-nums">₹480.00</span>
      </div>
    ),
  },
  {
    step: '03',
    icon: QrCode,
    title: 'Accept Payment',
    description: 'Complete checkout through cash or dynamic UPI QR payments.',
    mini: (
      <div className="flex items-center justify-between rounded-sm border border-border bg-canvas px-2.5 py-1.5 text-[11px]">
        <span className="font-medium text-foreground">Cash / UPI</span>
        <span className="rounded-sm bg-primary-subtle px-1.5 py-0.5 text-[10px] font-semibold text-primary">
          Verified
        </span>
      </div>
    ),
  },
  {
    step: '04',
    icon: BarChart3,
    title: 'Track Performance',
    description: 'Review completed sales, updated inventory and business performance.',
    mini: (
      <div className="flex items-end gap-1 rounded-sm border border-border bg-canvas px-2.5 py-1.5 h-[30px]">
        {[38, 62, 48, 84, 70, 96].map((h, i) => (
          <span
            key={i}
            style={{ height: `${h}%` }}
            className="flex-1 rounded-t-[2px] bg-primary/80"
            aria-hidden="true"
          />
        ))}
      </div>
    ),
  },
]

/**
 * Single cohesive 4-stage workflow section replacing the three repetitive
 * screenshot showcases and the plain "three simple steps" block.
 */
function WorkflowShowcase() {
  return (
    <section
      id="workflow"
      aria-labelledby="workflow-heading"
      className="ei-landing-section-subtle scroll-mt-16 border-b border-border/70 py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.08em] text-primary">
            How it works
          </span>
          <h2
            id="workflow-heading"
            className="ei-display-heading mt-2 text-[28px] font-bold leading-[1.2] tracking-[-0.02em] text-foreground sm:text-[34px]"
          >
            From inventory to payment.
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
            One connected workflow for your everyday business.
          </p>
        </Reveal>

        <ol className="mt-12 grid grid-cols-1 items-stretch gap-3 lg:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] lg:gap-2">
          {WORKFLOW_STAGES.map((stage, index) => {
            const Icon = stage.icon
            const isLast = index === WORKFLOW_STAGES.length - 1
            return (
              <li key={stage.step} className="contents">
                <Reveal
                  delay={index * 55}
                  className="flex h-full flex-col justify-between gap-4 rounded-lg border border-border bg-surface p-5 transition-colors hover:border-primary/35"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-primary-subtle text-primary">
                        <Icon className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden="true" />
                      </span>
                      <span className="text-[11px] font-semibold text-muted-foreground tabular-nums">
                        {stage.step}
                      </span>
                    </div>
                    <h3 className="mt-4 text-[16px] font-semibold text-foreground">
                      {stage.title}
                    </h3>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
                      {stage.description}
                    </p>
                  </div>

                  {stage.mini}
                </Reveal>

                {!isLast && (
                  <div
                    aria-hidden="true"
                    className="flex items-center justify-center py-1 text-primary/60 lg:py-0"
                  >
                    <ArrowRight className="hidden h-4 w-4 lg:block" />
                    <ArrowDown className="h-4 w-4 lg:hidden" />
                  </div>
                )}
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}

export { WorkflowShowcase }
