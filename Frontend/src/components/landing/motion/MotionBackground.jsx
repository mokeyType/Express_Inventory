import { cn } from '@/lib/utils'

/**
 * Restrained, static ambient grid and emerald radial glow layer for Hero and CTA sections.
 * Decorative only (aria-hidden), zero continuous animations, zero heavy blur filters.
 */
function MotionBackground({ variant = 'hero', className }) {
  if (variant === 'cta') {
    return (
      <div
        aria-hidden="true"
        className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}
      >
        <div className="ei-landing-grid-cta absolute inset-0" />
        <div className="ei-landing-glow-cta absolute inset-0" />
      </div>
    )
  }

  return (
    <div
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}
    >
      <div className="ei-landing-grid absolute inset-0" />
      <div className="ei-landing-glow-hero absolute inset-x-0 bottom-0 top-12" />
    </div>
  )
}

export { MotionBackground }
