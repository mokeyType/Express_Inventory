import { Check } from 'lucide-react'
import { Reveal } from './motion'

const ABOUT_HIGHLIGHTS = [
  'Simple inventory management with live available and reserved stock.',
  'Convenient sales recording with cash and manual-confirm UPI payments.',
  'Independent accounts — your records stay scoped to your own store.',
  'Easy onboarding with an optional, replayable guided tour.',
]

/**
 * Concise, shopkeeper-friendly About section with zero fake stats or jargon.
 */
function BusinessSection() {
  return (
    <section
      id="about"
      aria-labelledby="business-heading"
      className="scroll-mt-16 border-b border-border/70 bg-[#eaf4fc]/55 py-16 dark:bg-[#142338]/55 sm:py-20 lg:py-24"
    >
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:items-center lg:gap-12 lg:px-8">
        <Reveal className="flex flex-col gap-3 lg:col-span-6">
          <span className="inline-block w-fit text-[11px] font-semibold uppercase tracking-[0.08em] text-primary">
            About ExpressInventory
          </span>
          <h2
            id="business-heading"
            className="ei-display-heading text-[26px] font-bold leading-[1.2] tracking-[-0.02em] text-foreground sm:text-[32px]"
          >
            Built for shopkeepers and small businesses.
          </h2>
          <p className="max-w-xl text-[15px] leading-[1.65] text-muted-foreground">
            One straightforward workspace to keep stock organized, record daily sales, accept
            payments and get started quickly — without unnecessary complexity.
          </p>
        </Reveal>

        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-6 lg:grid-cols-1">
          {ABOUT_HIGHLIGHTS.map((point, index) => (
            <Reveal
              as="li"
              key={point}
              delay={index * 45}
              className="flex items-start gap-3 rounded-md border border-border bg-surface px-4 py-3"
            >
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-primary">
                <Check className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
              </span>
              <span className="text-[13.5px] leading-relaxed text-foreground">{point}</span>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  )
}

export { BusinessSection }
