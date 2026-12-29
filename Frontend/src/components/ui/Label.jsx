import { cn } from '@/lib/utils'

/**
 * Accessible form label with consistent typography and spacing.
 */
function Label({ className, required = false, children, ref, ...props }) {
  return (
    <label
      ref={ref}
      className={cn(
        'inline-flex items-center gap-1 text-[13px] font-medium leading-none text-foreground',
        'peer-disabled:cursor-not-allowed peer-disabled:opacity-60',
        className,
      )}
      {...props}
    >
      {children}
      {required && (
        <span className="text-error" aria-hidden="true">
          *
        </span>
      )}
    </label>
  )
}

export { Label }
