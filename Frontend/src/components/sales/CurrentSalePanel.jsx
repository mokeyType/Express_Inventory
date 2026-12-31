import { ShoppingCart } from 'lucide-react'
import CartItem from './CartItem'
import TransactionSummary from './TransactionSummary'

/**
 * Right-column Current sale panel (also reused inside the mobile drawer).
 */
function CurrentSalePanel({
  items,
  summary,
  paymentMethod,
  upiEnabled,
  onPaymentMethodChange,
  error,
  errorUncertain = false,
  conflicts = null,
  canSubmit,
  isSubmitting = false,
  onQuantityChange,
  onRemoveProduct,
  onCompleteSale,
  onClearSale,
  showHeader = true,
}) {
  return (
    <div className="flex h-full min-h-0 flex-col bg-surface">
      {showHeader && (
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border px-4 py-3.5">
          <h2 className="ei-component-heading">Current sale</h2>
          <span className="text-[12px] font-medium text-muted-foreground tabular-nums">
            {summary.totalQuantity} {summary.totalQuantity === 1 ? 'item' : 'items'}
          </span>
        </div>
      )}

      {items.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 py-12 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-surface-subtle text-muted-foreground">
            <ShoppingCart className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="text-[14px] font-medium text-foreground">No products selected</p>
          <p className="text-[13px] text-muted-foreground">
            Select products to begin a sale.
          </p>
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto">
          {items.map((item) => (
            <CartItem
              key={item.productId}
              item={item}
              onQuantityChange={onQuantityChange}
              onRemove={onRemoveProduct}
              disabled={isSubmitting}
            />
          ))}
        </div>
      )}

      <TransactionSummary
        summary={summary}
        paymentMethod={paymentMethod}
        upiEnabled={upiEnabled}
        onPaymentMethodChange={onPaymentMethodChange}
        error={error}
        errorUncertain={errorUncertain}
        conflicts={conflicts}
        canSubmit={canSubmit}
        isSubmitting={isSubmitting}
        hasItems={items.length > 0}
        onSubmit={onCompleteSale}
        onClear={onClearSale}
      />
    </div>
  )
}

export default CurrentSalePanel
