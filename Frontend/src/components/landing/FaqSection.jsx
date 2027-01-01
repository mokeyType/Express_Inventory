import { useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { Reveal } from './motion'

const FAQ_ITEMS = [
  {
    id: 'who',
    question: 'Who is ExpressInventory designed for?',
    answer:
      'ExpressInventory is built for shopkeepers and small business owners who want a clean, reliable way to manage products, record daily sales, and track stock without spreadsheets.',
  },
  {
    id: 'mobile',
    question: 'Can I use ExpressInventory on my smartphone?',
    answer:
      'Yes. The entire workspace — including inventory management, point-of-sale checkout, pending sales, and settings — adapts smoothly to phones, tablets, and desktop screens.',
  },
  {
    id: 'payments',
    question: 'Can I accept cash and UPI payments?',
    answer:
      'Yes. Cash payments are always enabled, and you can add your own UPI ID in Settings to generate amount-specific QR codes. Customer payments go directly to your account, and you manually confirm receipt after checking your bank or UPI app.',
  },
  {
    id: 'isolation',
    question: 'How is my inventory separated from other users?',
    answer:
      'Every product, sale, payment setting, and transaction is strictly tied to your authenticated account. Other users cannot view or modify your store records.',
  },
  {
    id: 'onboarding',
    question: "What if I don't know how to use the application?",
    answer:
      'ExpressInventory includes a built-in guided product tour that walks you through Dashboard, Products, Sales, Stock Reservation, Payments, and Settings. You can replay it anytime from Settings → Demo & Tutorials.',
  },
  {
    id: 'google',
    question: 'Can I sign in using my Google account?',
    answer:
      'Yes. You can register and sign in with Google OAuth or email and password. Google users can also create a password later in Settings using email OTP verification.',
  },
  {
    id: 'pricing',
    question: 'Is ExpressInventory free to use?',
    answer:
      'Yes. ExpressInventory is currently free to use with no payment gateway fees, because customer UPI payments are transferred directly to your own UPI account.',
  },
]

/**
 * Accessible FAQ accordion using smooth CSS grid-template-rows animation.
 */
function FaqSection() {
  const [openId, setOpenId] = useState('who')

  const toggle = (id) => {
    setOpenId((prev) => (prev === id ? null : id))
  }

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="ei-landing-section-subtle scroll-mt-16 border-b border-border/70 py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <Reveal className="text-center">
          <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.08em] text-primary">
            FAQ
          </span>
          <h2
            id="faq-heading"
            className="ei-display-heading mt-2 text-[26px] font-bold leading-[1.2] tracking-[-0.02em] text-foreground sm:text-[32px]"
          >
            Frequently asked questions.
          </h2>
          <p className="mt-2.5 text-[15px] text-muted-foreground">
            Quick answers about managing your store with ExpressInventory.
          </p>
        </Reveal>

        <div className="mt-10 flex flex-col divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface">
          {FAQ_ITEMS.map((item) => {
            const isOpen = openId === item.id
            const buttonId = `faq-btn-${item.id}`
            const panelId = `faq-panel-${item.id}`

            return (
              <div key={item.id}>
                <h3>
                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggle(item.id)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-[14.5px] font-semibold text-foreground transition-colors hover:bg-surface-subtle/60 ei-focus-ring"
                  >
                    <span>{item.question}</span>
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-sm bg-surface-subtle text-muted-foreground">
                      {isOpen ? (
                        <Minus className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                      ) : (
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </span>
                  </button>
                </h3>
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  data-open={isOpen ? 'true' : 'false'}
                  className="ei-faq-panel"
                >
                  <div className="ei-faq-panel-inner">
                    <p className="px-5 pb-4 text-[14px] leading-relaxed text-muted-foreground">
                      {item.answer}
                    </p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export { FaqSection }
