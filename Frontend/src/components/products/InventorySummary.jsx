import { AlertTriangle, Clock, Package, PackageX } from 'lucide-react'
import { Skeleton } from '@/components/ui'
import { LOW_STOCK_THRESHOLD } from '@/services/productService'
import { cn } from '@/lib/utils'

function InventorySummary({ summary, loading, activeView, onSelectView }) {
  const cards = [
    {
      id: 'all',
      label: 'Total products',
      value: summary.total,
      icon: Package,
      valueClass: 'text-foreground',
      iconClass: 'text-muted-foreground',
    },
    {
      id: 'low',
      label: `Low stock (< ${LOW_STOCK_THRESHOLD})`,
      value: summary.lowStock,
      icon: AlertTriangle,
      valueClass: 'text-warning',
      iconClass: 'text-warning',
    },
    {
      id: 'reserved',
      label: 'Fully reserved',
      value: summary.fullyReserved ?? 0,
      icon: Clock,
      valueClass: 'text-warning',
      iconClass: 'text-warning',
    },
    {
      id: 'out',
      label: 'Out of stock',
      value: summary.outOfStock,
      icon: PackageX,
      valueClass: 'text-error',
      iconClass: 'text-error',
    },
  ]

  return (
    <section
      aria-label="Inventory summary"
      className="grid grid-cols-2 gap-3 lg:grid-cols-4"
    >
      {cards.map((card) => {
        const Icon = card.icon
        const isActive = activeView === card.id

        return (
          <button
            key={card.id}
            type="button"
            onClick={() => onSelectView(card.id)}
            aria-pressed={isActive}
            className={cn(
              'flex flex-col gap-2 rounded-md border bg-surface px-4 py-3.5 text-left',
              'ei-transition ei-focus-ring hover:border-border-strong',
              isActive ? 'border-primary bg-primary-subtle/30' : 'border-border',
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-muted-foreground">
                {card.label}
              </span>
              <Icon className={cn('h-4 w-4 shrink-0', card.iconClass)} aria-hidden="true" />
            </div>

            {loading ? (
              <Skeleton className="h-7 w-14" />
            ) : (
              <span
                className={cn(
                  'text-[22px] font-semibold leading-tight tabular-nums',
                  card.value === null ? 'text-muted-foreground' : card.valueClass,
                )}
              >
                {card.value === null ? '—' : card.value.toLocaleString('en-IN')}
              </span>
            )}
          </button>
        )
      })}
    </section>
  )
}

export default InventorySummary
