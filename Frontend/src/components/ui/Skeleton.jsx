import { cn } from '@/lib/utils'

/**
 * Neutral skeleton placeholder matching ExpressInventory surfaces and reduced-motion rules.
 */
function Skeleton({ className, ...props }) {
  return (
    <div
      aria-hidden="true"
      className={cn('animate-pulse rounded-sm bg-surface-muted', className)}
      {...props}
    />
  )
}

export { Skeleton }
