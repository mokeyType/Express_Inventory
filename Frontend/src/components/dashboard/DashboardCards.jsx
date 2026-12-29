import { AlertTriangle, BarChart3, IndianRupee, Receipt } from 'lucide-react'
import { formatCurrency } from '@/lib/formatters'
import { LOW_STOCK_THRESHOLD } from '@/services/productService'
import MetricCard from './MetricCard'

/**
 * Four-column KPI grid pairing three date-scoped sales metrics with current low-stock count.
 * Clearly distinguishes period-filtered sales data from current inventory status.
 */
function DashboardCards({
  metrics,
  rangeCaption,
  isComplete,
  salesLoading,
  salesError,
  lowStockCount,
  inventoryLoading,
  inventoryError,
}) {
  const scopeNote = isComplete ? rangeCaption : `${rangeCaption} (latest sales sample)`

  return (
    <section
      aria-label="Key metrics"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
    >
      <MetricCard
        label="Total revenue"
        value={formatCurrency(metrics.totalRevenue)}
        caption={scopeNote}
        icon={IndianRupee}
        loading={salesLoading}
        error={Boolean(salesError)}
      />

      <MetricCard
        label="Total sales"
        value={metrics.totalSales.toLocaleString('en-IN')}
        caption={rangeCaption}
        icon={Receipt}
        loading={salesLoading}
        error={Boolean(salesError)}
      />

      <MetricCard
        label="Average sale value"
        value={formatCurrency(metrics.averageSaleValue)}
        caption={scopeNote}
        icon={BarChart3}
        loading={salesLoading}
        error={Boolean(salesError)}
      />

      <MetricCard
        label="Low stock items"
        value={lowStockCount !== null ? lowStockCount.toLocaleString('en-IN') : '—'}
        caption={`Current stock (< ${LOW_STOCK_THRESHOLD})`}
        icon={AlertTriangle}
        loading={inventoryLoading}
        error={Boolean(inventoryError) || lowStockCount === null}
        valueClassName={lowStockCount > 0 ? 'text-warning' : 'text-foreground'}
      />
    </section>
  )
}

export default DashboardCards
