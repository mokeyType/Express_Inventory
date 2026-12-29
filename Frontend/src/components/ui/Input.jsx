import { cn } from '@/lib/utils'

/**
 * Text/number/date/search input with standardized height, border, focus, and invalid states.
 */
function Input({ className, type = 'text', size = 'md', ref, ...props }) {
  const sizeClass = size === 'sm' ? 'h-8 px-2.5 text-[13px]' : size === 'lg' ? 'h-10 px-3.5' : 'h-9 px-3'

  return (
    <input
      ref={ref}
      type={type}
      className={cn(
        'flex w-full rounded-sm border border-border bg-surface text-[14px] text-foreground',
        'placeholder:text-subtle-foreground',
        'ei-transition hover:border-border-strong ei-focus-ring',
        'aria-[invalid=true]:border-error aria-[invalid=true]:focus-visible:shadow-[0_0_0_3px_var(--color-error-subtle)]',
        'disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:text-muted-foreground disabled:opacity-70',
        sizeClass,
        className,
      )}
      {...props}
    />
  )
}

export { Input }
