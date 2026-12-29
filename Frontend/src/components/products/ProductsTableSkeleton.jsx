import { Skeleton } from '@/components/ui'

/**
 * Table skeleton preserving the approximate height of loaded rows to avoid layout shift.
 */
function ProductsTableSkeleton({ rows = 6 }) {
  return (
    <div aria-busy="true" aria-label="Loading products" className="border-t border-border">
      {/* Desktop skeleton header */}
      <div className="hidden h-10 items-center gap-4 border-b border-border bg-surface-subtle px-4 md:grid md:grid-cols-[2fr_1fr_1fr_0.8fr_0.6fr_0.9fr_48px]">
        <Skeleton className="h-3.5 w-20" />
        <Skeleton className="h-3.5 w-14" />
        <Skeleton className="h-3.5 w-16" />
        <Skeleton className="ml-auto h-3.5 w-12" />
        <Skeleton className="ml-auto h-3.5 w-10" />
        <Skeleton className="h-3.5 w-14" />
        <span />
      </div>

      {/* Rows */}
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className="flex h-[52px] items-center justify-between gap-4 border-b border-border px-4 last:border-b-0 md:grid md:grid-cols-[2fr_1fr_1fr_0.8fr_0.6fr_0.9fr_48px]"
        >
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-3.5 w-40" />
            <Skeleton className="h-3 w-24 md:hidden" />
          </div>
          <Skeleton className="hidden h-3.5 w-20 lg:block" />
          <Skeleton className="hidden h-3.5 w-24 md:block" />
          <Skeleton className="ml-auto h-3.5 w-16" />
          <Skeleton className="ml-auto hidden h-3.5 w-10 md:block" />
          <Skeleton className="hidden h-5 w-20 rounded-sm md:block" />
          <Skeleton className="ml-auto h-7 w-7 rounded-sm" />
        </div>
      ))}
    </div>
  )
}

export default ProductsTableSkeleton
