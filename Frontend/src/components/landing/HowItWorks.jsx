import { Reveal } from './motion'

const steps = [
  {
    number: '1',
    title: 'Add your products',
    description:
      'Create your inventory by entering product information, selling prices and available quantities.',
  },
  {
    number: '2',
    title: 'Record your sales',
    description:
      'Select products, adjust quantities and record transactions through the sales workspace.',
  },
  {
    number: '3',
    title: 'Monitor your business',
    description:
      'Review sales activity and keep track of your inventory.',
  },
]

/**
 * Simple three-step workflow mirroring the real ExpressInventory user flow.
 */
function HowItWorks() {
  return (
    <section
      aria-labelledby="how-it-works-heading"
      className="ei-landing-section-soft border-b border-border/70 py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2
            id="how-it-works-heading"
            className="text-[26px] font-semibold leading-[1.2] tracking-[-0.02em] text-foreground sm:text-[32px]"
          >
            Get started in three simple steps.
          </h2>
        </Reveal>

        <ol className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3 lg:gap-10">
          {steps.map((step, index) => (
            <Reveal
              as="li"
              key={step.number}
              delay={index * 110}
              className="ei-step-line flex flex-col gap-3 border-t border-border pt-6"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-sm bg-primary-subtle text-[13px] font-semibold text-primary tabular-nums">
                {step.number}
              </span>
              <h3 className="text-[16px] font-semibold text-foreground">{step.title}</h3>
              <p className="text-[14px] leading-[1.6] text-muted-foreground">
                {step.description}
              </p>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  )
}

export { HowItWorks }
