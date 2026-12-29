import { Skeleton } from '@/components/ui'
import { cn } from '@/lib/utils'

/**
 * Compact, understated KPI card displaying a single verified metric and its exact scope caption.
 */
function MetricCard({ label, value, caption, icon: Icon, loading = false, error = false, valueClassName }) {
  return (
    <article className="flex flex-col gap-2 rounded-md border border-border bg-surface p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-medium text-muted-foreground">{label}</span>
        {Icon && <Icon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />}
      </div>

      {loading ? (
        <Skeleton className="h-7 w-24" />
      ) : error ? (
        <span className="text-[20px] font-semibold leading-tight text-muted-foreground">—</span>
      ) : (
        <span
          className={cn(
            'text-[22px] font-semibold leading-tight tracking-[-0.02em] text-foreground tabular-nums',
            valueClassName,
          )}
        >
          {value}
        </span>
      )}

      <span className="text-[12px] text-muted-foreground">{caption}</span>
    </article>
  )
}

export default MetricCard
