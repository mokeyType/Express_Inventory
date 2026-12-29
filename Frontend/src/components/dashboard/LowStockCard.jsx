import { Link } from 'react-router-dom'
import { AlertTriangle, ArrowRight, CheckCircle2 } from 'lucide-react'
import { Badge, ErrorState, Skeleton } from '@/components/ui'
import { LOW_STOCK_THRESHOLD } from '@/services/productService'

/**
 * Displays current low-stock and out-of-stock products independently of the sales date range.
 * Sorted lowest stock first so out-of-stock items surface at the top.
 */
function LowStockCard({ products, totalLowStock, totalProducts, loading, error, onRetry }) {
  const hasProducts = totalProducts === null || totalProducts > 0

  return (
    <section
      aria-labelledby="low-stock-heading"
      className="flex min-w-0 flex-col rounded-md border border-border bg-surface p-5"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <h2 id="low-stock-heading" className="ei-component-heading flex items-center gap-1.5">
            <AlertTriangle className="h-4 w-4 text-warning" aria-hidden="true" />
            <span>Low stock</span>
          </h2>
          <p className="text-[12px] text-muted-foreground">
            Current inventory below {LOW_STOCK_THRESHOLD} units
          </p>
        </div>

        {!loading && !error && totalLowStock !== null && totalLowStock > 0 && (
          <Badge variant="warning" className="tabular-nums">
            {totalLowStock}
          </Badge>
        )}
      </div>

      <div className="mt-4 flex flex-1 flex-col">
        {loading ? (
          <div className="flex flex-col gap-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="flex items-center justify-between gap-3 py-1.5">
                <div className="flex flex-col gap-1">
                  <Skeleton className="h-3.5 w-36" />
                  <Skeleton className="h-3 w-20" />
                </div>
                <Skeleton className="h-5 w-16 rounded-sm" />
              </div>
            ))}
          </div>
        ) : error ? (
          <ErrorState
            title="Unable to load stock alerts"
            description={error}
            onRetry={onRetry}
            className="flex-1"
          />
        ) : !hasProducts ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-md border border-dashed border-border px-4 py-8 text-center">
            <p className="text-[13px] font-medium text-foreground">No products yet</p>
            <p className="text-[12px] text-muted-foreground">
              Add products to start tracking stock alerts.
            </p>
          </div>
        ) : products.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-1.5 rounded-md border border-dashed border-border px-4 py-8 text-center">
            <CheckCircle2 className="h-5 w-5 text-success" aria-hidden="true" />
            <p className="text-[13px] font-medium text-foreground">All products stocked</p>
            <p className="text-[12px] text-muted-foreground">
              No items are currently below {LOW_STOCK_THRESHOLD} units.
            </p>
          </div>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {products.map((product) => {
              const isOut = Number(product.stock) <= 0
              return (
                <li
                  key={product.productId}
                  className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-foreground">
                      {product.name}
                    </p>
                    <p className="truncate text-[12px] text-muted-foreground">
                      {product.brand} · {product.category}
                    </p>
                  </div>
                  <Badge variant={isOut ? 'error' : 'warning'} dot className="shrink-0 tabular-nums">
                    {isOut ? 'Out of stock' : `${product.stock} left`}
                  </Badge>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <div className="mt-4 border-t border-border pt-3">
        <Link
          to="/products"
          className="inline-flex items-center gap-1.5 rounded-sm text-[13px] font-medium text-primary ei-transition hover:text-primary-hover ei-focus-ring"
        >
          <span>Manage inventory</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </section>
  )
}

export default LowStockCard
