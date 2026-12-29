import { BarChart3 } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui'

function VolumeTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const point = payload[0].payload

  return (
    <div className="rounded-md border border-border bg-surface px-3 py-2 shadow-popover">
      <p className="text-[12px] font-medium text-muted-foreground">{point.label}</p>
      <p className="mt-0.5 text-[14px] font-semibold text-foreground tabular-nums">
        {point.salesCount} {point.salesCount === 1 ? 'sale' : 'sales'}
      </p>
    </div>
  )
}

/**
 * Secondary bar chart tracking distinct recorded sales count per day (kept separate from revenue).
 */
function SalesVolumeChart({ data, rangeCaption, loading, error, onRetry }) {
  const hasSales = data.some((point) => point.salesCount > 0)

  return (
    <section
      aria-labelledby="sales-volume-heading"
      className="flex min-w-0 flex-col gap-4 rounded-md border border-border bg-surface p-5"
    >
      <div className="flex flex-col gap-0.5">
        <h2 id="sales-volume-heading" className="ei-component-heading">
          Sales per day
        </h2>
        <p className="text-[13px] text-muted-foreground">
          Number of recorded sales · {rangeCaption}
        </p>
      </div>

      {loading ? (
        <Skeleton className="h-[220px] w-full rounded-md" />
      ) : error ? (
        <ErrorState
          title="Unable to load sales volume"
          description={error}
          onRetry={onRetry}
          className="min-h-[200px]"
        />
      ) : !hasSales ? (
        <EmptyState
          icon={BarChart3}
          title="No sales in this period"
          description="Try selecting a different date range or record a new sale."
          className="min-h-[200px]"
        />
      ) : (
        <div className="h-[220px] w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="var(--color-border)"
              />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                minTickGap={20}
                tick={{ fill: 'var(--color-text-secondary)', fontSize: 12 }}
              />
              <YAxis
                allowDecimals={false}
                axisLine={false}
                tickLine={false}
                width={32}
                tick={{ fill: 'var(--color-text-secondary)', fontSize: 12 }}
              />
              <Tooltip
                content={<VolumeTooltip />}
                cursor={{ fill: 'var(--color-surface-subtle)' }}
              />
              <Bar
                dataKey="salesCount"
                fill="var(--color-primary)"
                radius={[4, 4, 0, 0]}
                maxBarSize={32}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  )
}

export default SalesVolumeChart
