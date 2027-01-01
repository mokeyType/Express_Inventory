import { CheckCircle2, KeyRound, MailCheck, ShieldCheck, Store } from 'lucide-react'

const SECURITY_ITEMS = [
  {
    icon: CheckCircle2,
    title: 'Google account sign-in',
    detail: 'OAuth 2.0 sign-in linked directly to your account.',
    badge: 'Supported',
  },
  {
    icon: KeyRound,
    title: 'Password protection',
    detail: 'BCrypt-hashed passwords with email/password login.',
    badge: 'Active',
  },
  {
    icon: MailCheck,
    title: 'Email OTP verification',
    detail: '6-digit verification required when creating or updating passwords.',
    badge: 'Verified',
  },
  {
    icon: Store,
    title: 'Independent store workspace',
    detail: 'Every product, sale, and payment stays scoped to your account.',
    badge: 'Isolated',
  },
]

/**
 * Isolated security settings illustration (no live auth status or user info).
 */
function SecurityPreview() {
  return (
    <div
      data-no-swipe
      className="flex h-full flex-col rounded-md border border-border bg-surface p-4 text-foreground"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-sm bg-primary-subtle text-primary">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[13px] font-semibold text-foreground">Account security</p>
            <p className="text-[11px] text-muted-foreground">Illustrative overview</p>
          </div>
        </div>
      </div>

      <ul className="flex flex-1 flex-col gap-2">
        {SECURITY_ITEMS.map((item) => {
          const Icon = item.icon
          return (
            <li
              key={item.title}
              className="flex items-start justify-between gap-2.5 rounded-sm border border-border bg-canvas px-3 py-2.5"
            >
              <div className="flex min-w-0 items-start gap-2.5">
                <Icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-[12px] font-medium text-foreground">{item.title}</p>
                  <p className="text-[11px] leading-snug text-muted-foreground">{item.detail}</p>
                </div>
              </div>
              <span className="shrink-0 rounded-sm border border-success-border bg-success-subtle px-1.5 py-0.5 text-[10px] font-medium text-success">
                {item.badge}
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export { SecurityPreview }
