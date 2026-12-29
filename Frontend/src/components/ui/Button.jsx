import { Slot } from '@radix-ui/react-slot'
import { cva } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  [
    'inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0',
    'rounded-sm text-[14px] font-medium',
    'border border-transparent',
    'ei-transition ei-focus-ring',
    'disabled:pointer-events-none disabled:opacity-50',
    '[&_svg]:size-4 [&_svg]:shrink-0',
  ].join(' '),
  {
    variants: {
      variant: {
        primary:
          'bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-hover',
        secondary:
          'bg-surface-subtle text-foreground border-border hover:bg-surface-muted active:bg-surface-muted',
        outline:
          'bg-surface text-foreground border-border hover:bg-surface-subtle hover:border-border-strong',
        ghost:
          'bg-transparent text-muted-foreground hover:bg-surface-subtle hover:text-foreground',
        subtle:
          'bg-primary-subtle text-primary hover:bg-primary-subtle/80',
        destructive:
          'bg-error text-error-foreground hover:bg-error-hover active:bg-error-hover',
        'destructive-outline':
          'bg-surface text-error border-error-border hover:bg-error-subtle',
      },
      size: {
        sm: 'h-8 px-3 text-[13px]',
        md: 'h-9 px-4',
        lg: 'h-10 px-5',
        icon: 'h-9 w-9 p-0',
        'icon-sm': 'h-8 w-8 p-0',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
)

/**
 * Standard button & icon-button primitive aligned with ExpressInventory tokens.
 */
function Button({ className, variant, size, asChild = false, type = 'button', ref, ...props }) {
  const Comp = asChild ? Slot : 'button'

  return (
    <Comp
      ref={ref}
      type={asChild ? undefined : type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
}

export { Button }
