import { AlertTriangle, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui'
import { formatCurrency } from '@/lib/formatters'
import { cn } from '@/lib/utils'
import { calculateLineAmountPaise, fromPaise } from './posUtils'
import QuantityInput from './QuantityInput'

/**
 * Compact selected-product row inside the Current sale panel.
 */
function CartItem({ item, onQuantityChange, onRemove, disabled = false }) {
  const lineAmount = fromPaise(calculateLineAmountPaise(item.price, item.quantity))
  const exceedsStock = Number(item.quantity) > Number(item.stock)
  const outOfStock = Number(item.stock) <= 0

  return (
    <div
      className={cn(
        'flex flex-col gap-2 border-b border-border px-4 py-3 last:border-b-0',
        (exceedsStock || outOfStock) && 'bg-error-subtle/40',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-medium text-foreground">{item.name}</p>
          <p className="text-[12px] text-muted-foreground tabular-nums">
            {formatCurrency(item.price, { maximumFractionDigits: 2 })} / unit
          </p>
        </div>

        <Button
          variant="ghost"
          size="icon-sm"
          disabled={disabled}
          onClick={() => onRemove(item.productId)}
          aria-label={`Remove ${item.name}`}
          className="h-7 w-7 text-muted-foreground hover:bg-error-subtle hover:text-error"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>

      <div className="flex items-center justify-between gap-2">
        <QuantityInput
          value={item.quantity}
          max={item.stock}
          productName={item.name}
          disabled={disabled || outOfStock}
          onChange={(nextQty) => onQuantityChange(item.productId, nextQty)}
        />

        <span className="text-[13px] font-semibold text-foreground tabular-nums">
          {formatCurrency(lineAmount, { maximumFractionDigits: 2 })}
        </span>
      </div>

      {(exceedsStock || outOfStock) && (
        <p className="flex items-center gap-1.5 text-[12px] font-medium text-error">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            {outOfStock
              ? 'No longer in stock. Remove to continue.'
              : `Only ${item.stock} available. Adjust quantity.`}
          </span>
        </p>
      )}
    </div>
  )
}

export default CartItem
