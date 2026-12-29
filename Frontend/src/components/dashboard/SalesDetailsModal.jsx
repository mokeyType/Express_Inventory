import { useEffect, useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  ErrorState,
  Skeleton,
} from '@/components/ui'
import { formatCurrency, formatDate, formatTime } from '@/lib/formatters'
import { isAbortError, salesService } from '@/services/salesService'
import { getSaleTotal } from './analyticsUtils'

/**
 * Accessible sale details dialog loading historical transaction items on demand
 * from GET /sales/{id} (never substitutes current product prices).
 */
function SalesDetailsModal({ saleId, onClose }) {
  return (
    <Dialog
      open={Boolean(saleId)}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogContent className="sm:max-w-[560px]">
        {saleId ? <SalesDetailsBody key={saleId} saleId={saleId} /> : null}
      </DialogContent>
    </Dialog>
  )
}

function SalesDetailsBody({ saleId }) {
  const [sale, setSale] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retryKey, setRetryKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    async function loadDetails() {
      setLoading(true)
      setError('')
      try {
        const result = await salesService.getSaleById(saleId, { signal: controller.signal })
        if (active) {
          setSale(result)
        }
      } catch (err) {
        if (!isAbortError(err) && active) {
          setError(err?.message || 'Unable to load sale details.')
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    loadDetails()
    return () => {
      active = false
      controller.abort()
    }
  }, [saleId, retryKey])

  const items = Array.isArray(sale?.items) ? sale.items : []
  const totalQuantity = items.reduce((sum, item) => sum + Number(item.quantity || 0), 0)

  return (
    <>
      <DialogHeader>
        <DialogTitle className="tabular-nums">Sale #{saleId}</DialogTitle>
        <DialogDescription>
          {sale?.saleDate
            ? `${formatDate(sale.saleDate)}${sale.saleTime ? ` · ${formatTime(sale.saleTime)}` : ''}`
            : 'Historical transaction breakdown'}
        </DialogDescription>
      </DialogHeader>

      <div className="mt-4">
        {loading ? (
          <div className="flex flex-col gap-3">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : error ? (
          <ErrorState
            title="Unable to load sale details"
            description={error}
            onRetry={() => setRetryKey((current) => current + 1)}
          />
        ) : sale ? (
          <div className="flex flex-col gap-4">
            <div className="overflow-x-auto rounded-md border border-border">
              <table className="w-full border-collapse text-[13px]">
                <thead className="border-b border-border bg-surface-subtle">
                  <tr>
                    <th className="px-3 py-2 text-left text-[12px] font-medium text-muted-foreground">
                      Product
                    </th>
                    <th className="px-3 py-2 text-right text-[12px] font-medium text-muted-foreground">
                      Qty
                    </th>
                    <th className="px-3 py-2 text-right text-[12px] font-medium text-muted-foreground">
                      Unit price
                    </th>
                    <th className="px-3 py-2 text-right text-[12px] font-medium text-muted-foreground">
                      Amount
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {items.map((item) => {
                    const quantity = Number(item.quantity || 0)
                    const amount = Number(item.amount || 0)
                    const historicalUnitPrice =
                      item.price != null
                        ? Number(item.price)
                        : quantity > 0
                          ? amount / quantity
                          : 0

                    return (
                      <tr key={item.id ?? `${item.productId}-${quantity}`}>
                        <td className="px-3 py-2.5">
                          <p className="font-medium text-foreground">
                            {item.productName || 'Recorded product'}
                          </p>
                          {(item.brand || item.category) && (
                            <p className="text-[12px] text-muted-foreground">
                              {[item.brand, item.category].filter(Boolean).join(' · ')}
                            </p>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-right tabular-nums text-foreground">
                          {quantity}
                        </td>
                        <td className="px-3 py-2.5 text-right tabular-nums text-muted-foreground">
                          {formatCurrency(historicalUnitPrice, { maximumFractionDigits: 2 })}
                        </td>
                        <td className="px-3 py-2.5 text-right font-medium tabular-nums text-foreground">
                          {formatCurrency(amount, { maximumFractionDigits: 2 })}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-[13px]">
              <span className="text-muted-foreground tabular-nums">
                {items.length} {items.length === 1 ? 'line item' : 'line items'} ·{' '}
                {totalQuantity} {totalQuantity === 1 ? 'unit' : 'units'}
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-muted-foreground">Total</span>
                <span className="text-[18px] font-semibold text-foreground tabular-nums">
                  {formatCurrency(getSaleTotal(sale), { maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </>
  )
}

export default SalesDetailsModal
