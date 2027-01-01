import { Check } from 'lucide-react'
import { Reveal } from './motion'

const accountHighlights = [
  'Manage your inventory through your own account.',
  'Keep your product and sales records organized in one workspace.',
  'Sign in with email and password or Google.',
]

/**
 * Grounded positioning section explaining the practical purpose of ExpressInventory.
 */
function BusinessSection() {
  return (
    <section
      id="about"
      aria-labelledby="business-heading"
      className="ei-landing-section-subtle scroll-mt-16 border-b border-border/70 py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:items-center lg:gap-12 lg:px-8">
        <Reveal className="flex flex-col gap-4 lg:col-span-7">
          <h2
            id="business-heading"
            className="text-[26px] font-semibold leading-[1.2] tracking-[-0.02em] text-foreground sm:text-[32px]"
          >
            Built for the way small businesses work.
          </h2>
          <p className="max-w-2xl text-[15px] leading-[1.65] text-muted-foreground">
            ExpressInventory brings product management, sales recording and business insights into
            one straightforward workspace. It is designed for shopkeepers and small business owners
            who need a simpler way to manage everyday inventory and sales operations.
          </p>
        </Reveal>

        <ul className="flex flex-col gap-3.5 lg:col-span-5">
          {accountHighlights.map((point, index) => (
            <Reveal
              as="li"
              key={point}
              delay={index * 80}
              className="flex items-start gap-3"
            >
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-primary">
                <Check className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
              </span>
              <span className="text-[14px] leading-relaxed text-foreground">{point}</span>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  )
}

export { BusinessSection }
