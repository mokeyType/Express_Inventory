import { Plus } from 'lucide-react'
import { Button } from '@/components/ui'
import { formatCurrency } from '@/lib/formatters'
import { LOW_STOCK_THRESHOLD } from '@/services/productService'
import { cn } from '@/lib/utils'

/**
 * Compact POS catalog row showing real product details, stock state,
 * current cart quantity (if added), and an accessible add button.
 */
function ProductCatalogItem({ product, selectedQuantity = 0, onAdd, disabled = false }) {
  const availableStock = Number(product.availableStock ?? product.stock ?? 0)
  const reservedStock = Number(product.reservedStock ?? 0)
  const isFullyReserved = availableStock <= 0 && reservedStock > 0
  const isOutOfStock = availableStock <= 0
  const isLowStock = availableStock > 0 && availableStock < LOW_STOCK_THRESHOLD
  const isMaxReached = !isOutOfStock && selectedQuantity >= availableStock
  const isSelected = selectedQuantity > 0
  const cannotAdd = disabled || isOutOfStock || isMaxReached

  return (
    <div
      className={cn(
        'flex items-center justify-between gap-3 border-b border-border px-4 py-3 last:border-b-0',
        'ei-transition',
        isOutOfStock
          ? 'bg-surface-subtle/40 opacity-65'
          : isSelected
            ? 'bg-primary-subtle/40 hover:bg-primary-subtle/60'
            : 'hover:bg-surface-subtle/60',
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={cn(
              'truncate text-[14px] font-medium',
              isOutOfStock ? 'text-muted-foreground' : 'text-foreground',
            )}
          >
            {product.name}
          </span>
          {isSelected && (
            <span className="shrink-0 rounded-sm bg-primary-subtle px-1.5 py-0.5 text-[11px] font-medium text-primary tabular-nums">
              {selectedQuantity} in sale
            </span>
          )}
        </div>

        <p className="truncate text-[12px] text-muted-foreground">
          {product.brand} · {product.category}
        </p>

        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12px]">
          <span className="text-[13px] font-semibold text-foreground tabular-nums">
            {formatCurrency(product.price, { maximumFractionDigits: 2 })}
          </span>
          <span
            className={cn(
              'font-medium tabular-nums',
              isFullyReserved
                ? 'text-warning'
                : isOutOfStock
                  ? 'text-error'
                  : isLowStock
                    ? 'text-warning'
                    : 'text-success',
            )}
          >
            {isFullyReserved
              ? `Fully reserved (${reservedStock})`
              : isOutOfStock
                ? 'Out of stock'
                : `${availableStock} available${reservedStock > 0 ? ` · ${reservedStock} reserved` : ''}`}
          </span>
        </div>
      </div>

      <Button
        variant={isSelected ? 'subtle' : 'outline'}
        size="icon-sm"
        onClick={() => onAdd(product)}
        disabled={cannotAdd}
        aria-label={
          isOutOfStock
            ? `${product.name} is out of stock`
            : isMaxReached
              ? `Maximum available stock reached for ${product.name}`
              : `Add ${product.name} to sale`
        }
        title={
          isOutOfStock
            ? 'Out of stock'
            : isMaxReached
              ? `Max stock (${availableStock}) added`
              : `Add ${product.name}`
        }
        className={cn(
          !cannotAdd && !isSelected && 'border-primary/30 text-primary hover:bg-primary-subtle hover:border-primary/50',
        )}
      >
        <Plus className="h-4 w-4" strokeWidth={2.25} />
      </Button>
    </div>
  )
}

export default ProductCatalogItem
