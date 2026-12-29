import { cn } from '@/lib/utils'

/**
 * Clean, high-density operational table primitives inspired by Shopify Admin / Zoho Inventory.
 */
function Table({ className, wrapperClassName, ref, ...props }) {
  return (
    <div className={cn('w-full overflow-x-auto rounded-md border border-border bg-surface', wrapperClassName)}>
      <table
        ref={ref}
        className={cn('w-full caption-bottom border-collapse text-[13px] text-foreground', className)}
        {...props}
      />
    </div>
  )
}

function TableHeader({ className, ref, ...props }) {
  return (
    <thead
      ref={ref}
      className={cn('bg-surface-subtle [&_tr]:border-b [&_tr]:border-border', className)}
      {...props}
    />
  )
}

function TableBody({ className, ref, ...props }) {
  return (
    <tbody
      ref={ref}
      className={cn('[&_tr:last-child]:border-0', className)}
      {...props}
    />
  )
}

function TableFooter({ className, ref, ...props }) {
  return (
    <tfoot
      ref={ref}
      className={cn('border-t border-border bg-surface-subtle font-medium', className)}
      {...props}
    />
  )
}

function TableRow({ className, ref, ...props }) {
  return (
    <tr
      ref={ref}
      className={cn(
        'border-b border-border ei-transition hover:bg-surface-subtle/60',
        'data-[state=selected]:bg-primary-subtle/60',
        className,
      )}
      {...props}
    />
  )
}

function TableHead({ className, numeric = false, ref, ...props }) {
  return (
    <th
      ref={ref}
      className={cn(
        'h-10 px-4 text-left align-middle text-[12px] font-medium text-muted-foreground whitespace-nowrap',
        numeric && 'text-right',
        className,
      )}
      {...props}
    />
  )
}

function TableCell({ className, numeric = false, ref, ...props }) {
  return (
    <td
      ref={ref}
      className={cn(
        'px-4 py-3 align-middle text-[13px] text-foreground',
        numeric && 'text-right tabular-nums',
        className,
      )}
      {...props}
    />
  )
}

export { Table, TableHeader, TableBody, TableFooter, TableRow, TableHead, TableCell }
