import { TrendingUp } from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui'
import { formatCompactNumber, formatCurrency } from '@/lib/formatters'
import { cn } from '@/lib/utils'

function RevenueTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const point = payload[0].payload

  return (
    <div className="rounded-md border border-border bg-surface px-3 py-2 shadow-popover">
      <p className="text-[12px] font-medium text-muted-foreground">{point.label}</p>
      <p className="mt-0.5 text-[14px] font-semibold text-foreground tabular-nums">
        {formatCurrency(point.revenue, { maximumFractionDigits: 2 })}
      </p>
      <p className="text-[12px] text-muted-foreground tabular-nums">
        {point.salesCount} {point.salesCount === 1 ? 'sale' : 'sales'}
      </p>
    </div>
  )
}

/**
 * Primary linear area chart displaying recorded sales revenue over the selected period.
 * Uses straight line segments (never smoothed) so intermediate points are not implied.
 */
function RevenueChart({
  data,
  totalRevenue,
  rangeCaption,
  isComplete,
  loading,
  error,
  onRetry,
}) {
  const hasSales = data.some((point) => point.revenue > 0 || point.salesCount > 0)
  const peakPoint = data.reduce(
    (best, point) => (point.revenue > (best?.revenue ?? -1) ? point : best),
    null,
  )

  return (
    <section
      aria-labelledby="revenue-chart-heading"
      className="flex min-w-0 flex-col gap-4 rounded-md border border-border bg-surface p-5"
    >
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-0.5">
          <h2 id="revenue-chart-heading" className="ei-section-heading">
            Revenue over time
          </h2>
          <p className="text-[13px] text-muted-foreground">
            Recorded sales revenue · {rangeCaption}
            {!isComplete && ' (latest sales sample)'}
          </p>
        </div>

        {!loading && !error && (
          <span className="text-[22px] font-semibold tracking-[-0.02em] text-foreground tabular-nums">
            {formatCurrency(totalRevenue)}
          </span>
        )}
      </div>

      {loading ? (
        <div className="flex h-[260px] flex-col justify-end gap-3">
          <Skeleton className="h-[220px] w-full rounded-md" />
          <div className="flex justify-between gap-2">
            <Skeleton className="h-3 w-12" />
            <Skeleton className="h-3 w-12" />
            <Skeleton className="h-3 w-12" />
            <Skeleton className="h-3 w-12" />
          </div>
        </div>
      ) : error ? (
        <ErrorState
          title="Unable to load revenue chart"
          description={error}
          onRetry={onRetry}
          className="min-h-[240px]"
        />
      ) : !hasSales ? (
        <EmptyState
          icon={TrendingUp}
          title="No sales in this period"
          description="Try selecting a different date range or record a new sale."
          className="min-h-[240px]"
        />
      ) : (
        <figure className="flex flex-col gap-2">
          <div className="h-[260px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="eiRevenueFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.14} />
                    <stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="var(--color-border)"
                />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  minTickGap={24}
                  tick={{ fill: 'var(--color-text-secondary)', fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  width={56}
                  tickFormatter={(value) => formatCompactNumber(value)}
                  tick={{ fill: 'var(--color-text-secondary)', fontSize: 12 }}
                />
                <Tooltip
                  content={<RevenueTooltip />}
                  cursor={{ stroke: 'var(--color-border-strong)', strokeDasharray: '3 3' }}
                />
                <Area
                  type="linear"
                  dataKey="revenue"
                  stroke="var(--color-primary)"
                  strokeWidth={2}
                  fill="url(#eiRevenueFill)"
                  dot={{ r: 3, fill: 'var(--color-primary)', strokeWidth: 0 }}
                  activeDot={{ r: 5, fill: 'var(--color-primary)', stroke: 'var(--color-surface)', strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <figcaption
            className={cn(
              'flex flex-wrap items-center justify-between gap-2 text-[12px] text-muted-foreground',
            )}
          >
            <span>
              {peakPoint && peakPoint.revenue > 0
                ? `Highest day: ${peakPoint.label} (${formatCurrency(peakPoint.revenue)})`
                : 'Daily recorded sales totals'}
            </span>
            <span className="tabular-nums">
              {data.filter((d) => d.salesCount > 0).length} active{' '}
              {data.filter((d) => d.salesCount > 0).length === 1 ? 'day' : 'days'}
            </span>
          </figcaption>
        </figure>
      )}
    </section>
  )
}

export default RevenueChart
