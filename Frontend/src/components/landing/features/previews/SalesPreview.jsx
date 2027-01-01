import { useMemo, useState } from 'react'
import { ArrowRight, Minus, Plus } from 'lucide-react'

const INITIAL_CART = [
  { id: 's1', name: 'Basmati Rice', unitPrice: 120, qty: 2, maxStock: 12 },
  { id: 's2', name: 'Cooking Oil', unitPrice: 150, qty: 1, maxStock: 8 },
  { id: 's3', name: 'Sugar', unitPrice: 45, qty: 2, maxStock: 15 },
]

/**
 * Isolated mock sales cart with local quantity controls and live total calculation.
 * Clicking "Proceed to payment" navigates to the Payments preview slide (never creates a sale).
 */
function SalesPreview({ onProceedToPayment }) {
  const [items, setItems] = useState(INITIAL_CART)

  const total = useMemo(
    () => items.reduce((sum, item) => sum + item.unitPrice * item.qty, 0),
    [items],
  )
  const totalQty = useMemo(() => items.reduce((sum, item) => sum + item.qty, 0), [items])

  const updateQty = (id, delta) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item
        const nextQty = Math.min(item.maxStock, Math.max(0, item.qty + delta))
        return { ...item, qty: nextQty }
      }),
    )
  }

  return (
    <div
      data-no-swipe
      className="flex h-full flex-col rounded-md border border-border bg-surface p-4 text-foreground"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <p className="text-[13px] font-semibold text-foreground">Current sale</p>
          <p className="text-[11px] text-muted-foreground">Sample preview · Interactive cart</p>
        </div>
        <span className="rounded-sm bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">
          {totalQty} units
        </span>
      </div>

      <ul className="flex flex-1 flex-col divide-y divide-border rounded-sm border border-border bg-canvas/40">
        {items.map((item) => (
          <li key={item.id} className="flex items-center justify-between gap-2 px-3 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-medium text-foreground">{item.name}</p>
              <p className="text-[11px] text-muted-foreground tabular-nums">
                ₹{item.unitPrice} each
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => updateQty(item.id, -1)}
                disabled={item.qty <= 0}
                aria-label={`Decrease ${item.name} quantity`}
                className="inline-flex h-6 w-6 items-center justify-center rounded-sm border border-border bg-surface text-foreground transition-colors hover:bg-surface-subtle disabled:opacity-40"
              >
                <Minus className="h-3 w-3" aria-hidden="true" />
              </button>
              <span className="w-5 text-center text-[12px] font-semibold tabular-nums">
                {item.qty}
              </span>
              <button
                type="button"
                onClick={() => updateQty(item.id, 1)}
                disabled={item.qty >= item.maxStock}
                aria-label={`Increase ${item.name} quantity`}
                className="inline-flex h-6 w-6 items-center justify-center rounded-sm border border-border bg-surface text-foreground transition-colors hover:bg-surface-subtle disabled:opacity-40"
              >
                <Plus className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>

            <span className="w-14 text-right text-[12px] font-semibold tabular-nums text-foreground">
              ₹{(item.unitPrice * item.qty).toLocaleString('en-IN')}
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-3 flex flex-col gap-2.5 border-t border-border pt-3">
        <div className="flex items-center justify-between">
          <span className="text-[12px] text-muted-foreground">Total amount</span>
          <span className="text-[18px] font-semibold tabular-nums text-foreground">
            ₹{total.toLocaleString('en-IN')}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onProceedToPayment?.(total)}
          disabled={total <= 0}
          className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-sm bg-primary px-3 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-50"
        >
          <span>Proceed to payment</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

export { SalesPreview }
