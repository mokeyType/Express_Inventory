import { Link } from 'react-router-dom'
import { AlertCircle, AlertTriangle, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui'
import { formatCurrency } from '@/lib/formatters'

/**
 * Anchored bottom summary block displaying totals, clear error / uncertain-outcome alerts,
 * "Complete sale" primary action, and "Clear sale" action.
 */
function TransactionSummary({
  summary,
  error,
  errorUncertain = false,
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

      <div className="flex items-baseline justify-between border-t border-border pt-3">
        <span className="text-[13px] font-medium text-muted-foreground">Total amount</span>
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
              <Link to="/dashboard#sales-history">View sales history</Link>
            </Button>
          </div>
        ) : (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-sm border border-error-border bg-error-subtle px-3 py-2.5 text-[12px] leading-relaxed text-error"
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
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
          <span>{isSubmitting ? 'Recording sale…' : 'Complete sale'}</span>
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
