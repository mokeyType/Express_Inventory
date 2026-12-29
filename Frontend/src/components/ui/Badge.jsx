import { cva } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  [
    'inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5',
    'text-[12px] font-medium leading-4 whitespace-nowrap',
  ].join(' '),
  {
    variants: {
      variant: {
        neutral: 'border-border bg-surface-subtle text-muted-foreground',
        primary: 'border-transparent bg-primary-subtle text-primary',
        success: 'border-success-border bg-success-subtle text-success',
        warning: 'border-warning-border bg-warning-subtle text-warning',
        error: 'border-error-border bg-error-subtle text-error',
      },
    },
    defaultVariants: {
      variant: 'neutral',
    },
  },
)

const dotColors = {
  neutral: 'bg-muted-foreground',
  primary: 'bg-primary',
  success: 'bg-success',
  warning: 'bg-warning',
  error: 'bg-error',
}

/**
 * Semantic status indicator for stock availability, transaction statuses, and labels.
 */
function Badge({ className, variant = 'neutral', dot = false, children, ...props }) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props}>
      {dot && (
        <span
          className={cn('h-1.5 w-1.5 shrink-0 rounded-full', dotColors[variant] || dotColors.neutral)}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  )
}

export { Badge }
