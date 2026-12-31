import { Link } from 'react-router-dom'
import { AlertCircle, AlertTriangle, Banknote, Loader2, QrCode } from 'lucide-react'
import { Button } from '@/components/ui'
import { formatCurrency } from '@/lib/formatters'
import { cn } from '@/lib/utils'

/**
 * Anchored bottom summary block displaying payment method selection (Cash / UPI),
 * estimated totals, structured conflict / uncertain-outcome alerts,
 * and "Proceed to payment" primary action.
 */
function TransactionSummary({
  summary,
  paymentMethod = 'CASH',
  upiEnabled = false,
  onPaymentMethodChange,
  error,
  errorUncertain = false,
  conflicts = null,
  canSubmit,
  isSubmitting = false,
  hasItems = false,
  onSubmit,
  onClear,
}) {
  return (
    <div className="flex shrink-0 flex-col gap-3 border-t border-border bg-surface p-4">
      <div className="flex flex-col gap-1.5 text-[13px]">
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Unique products</span>
          <span className="font-medium text-foreground tabular-nums">
            {summary.uniqueProducts}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Total quantity</span>
          <span className="font-medium text-foreground tabular-nums">
            {summary.totalQuantity}
          </span>
        </div>
      </div>

      {/* Stage 2: Payment method selection */}
      {hasItems && (
        <div className="flex flex-col gap-1.5 border-t border-border pt-2.5">
          <span className="text-[12px] font-medium text-muted-foreground">Payment method</span>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Payment method">
            <button
              type="button"
              role="radio"
              aria-checked={paymentMethod === 'CASH'}
              disabled={isSubmitting}
              onClick={() => onPaymentMethodChange?.('CASH')}
              className={cn(
                'flex h-9 items-center justify-center gap-1.5 rounded-sm border text-[13px] font-medium ei-transition ei-focus-ring',
                paymentMethod === 'CASH'
                  ? 'border-primary bg-primary-subtle text-primary'
                  : 'border-border bg-surface text-foreground hover:border-border-strong',
              )}
            >
              <Banknote className="h-4 w-4" aria-hidden="true" />
              <span>Cash</span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={paymentMethod === 'UPI'}
              disabled={isSubmitting || !upiEnabled}
              onClick={() => onPaymentMethodChange?.('UPI')}
              className={cn(
                'flex h-9 items-center justify-center gap-1.5 rounded-sm border text-[13px] font-medium ei-transition ei-focus-ring disabled:opacity-50',
                paymentMethod === 'UPI'
                  ? 'border-primary bg-primary-subtle text-primary'
                  : 'border-border bg-surface text-foreground hover:border-border-strong',
              )}
            >
              <QrCode className="h-4 w-4" aria-hidden="true" />
              <span>UPI</span>
            </button>
          </div>
          {!upiEnabled && (
            <p className="text-[12px] text-muted-foreground">
              UPI not enabled.{' '}
              <Link to="/settings" className="font-medium text-primary hover:underline">
                Configure UPI
              </Link>
            </p>
          )}
        </div>
      )}

      <div className="flex items-baseline justify-between border-t border-border pt-3">
        <span className="text-[13px] font-medium text-muted-foreground">Estimated total</span>
        <span className="text-[24px] font-semibold leading-none tracking-[-0.02em] text-foreground tabular-nums">
          {formatCurrency(summary.totalAmount, { maximumFractionDigits: 2 })}
        </span>
      </div>

      {error && (
        errorUncertain ? (
          <div
            role="alert"
            className="flex flex-col gap-2 rounded-sm border border-warning-border bg-warning-subtle px-3 py-2.5 text-[12px] leading-relaxed text-foreground"
          >
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
              <div className="flex flex-col gap-0.5">
                <span className="font-semibold text-foreground">
                  Sale status could not be confirmed
                </span>
                <span className="text-muted-foreground">{error}</span>
              </div>
            </div>
            <Button asChild variant="outline" size="sm" className="self-start bg-surface">
              <Link to="/pending-sales">Check pending sales</Link>
            </Button>
          </div>
        ) : (
          <div
            role="alert"
            className="flex flex-col gap-1.5 rounded-sm border border-error-border bg-error-subtle px-3 py-2.5 text-[12px] leading-relaxed text-error"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
            {Array.isArray(conflicts) && conflicts.length > 0 && (
              <ul className="ml-5 list-disc space-y-0.5 text-[12px] text-foreground">
                {conflicts.map((c) => (
                  <li key={c.productId} className="tabular-nums">
                    <strong>{c.productName}</strong>: requested {c.requestedQuantity}, only{' '}
                    {c.availableQuantity} available
                  </li>
                ))}
              </ul>
            )}
          </div>
        )
      )}

      <div className="flex flex-col gap-2 pt-0.5">
        <Button
          size="lg"
          className="w-full"
          disabled={!canSubmit}
          onClick={onSubmit}
        >
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          <span>{isSubmitting ? 'Reserving stock…' : 'Proceed to payment'}</span>
        </Button>

        {hasItems && (
          <Button
            variant="outline"
            size="md"
            className="w-full"
            disabled={isSubmitting}
            onClick={onClear}
          >
            Clear sale
          </Button>
        )}
      </div>
    </div>
  )
}

export default TransactionSummary
