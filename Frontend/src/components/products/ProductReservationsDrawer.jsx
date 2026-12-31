import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { ArrowRight, Banknote, Clock, QrCode, X } from 'lucide-react'
import { Badge, Button, EmptyState, ErrorState, Skeleton } from '@/components/ui'
import { formatCurrency } from '@/lib/formatters'
import { isAbortError, productService } from '@/services/productService'

function formatTime(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function ProductReservationsDrawer({ product, onClose }) {
  const open = Boolean(product)
  const [reservations, setReservations] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!product) return undefined
    const controller = new AbortController()
    async function load() {
      setLoading(true)
      setError('')
      try {
        const list = await productService.getProductReservations(product.productId, {
          signal: controller.signal,
        })
        setReservations(list)
      } catch (err) {
        if (!isAbortError(err)) {
          setError(err?.message || 'Unable to load reservations.')
        }
      } finally {
        setLoading(false)
      }
    }
    load()
    return () => controller.abort()
  }, [product])

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogPrimitive.Portal>
        {open && (
          <>
            <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-overlay" />
            <DialogPrimitive.Content className="fixed inset-y-0 right-0 z-[55] flex w-full flex-col border-l border-border bg-surface text-foreground shadow-dialog focus:outline-none sm:w-[440px]">
              <div className="flex shrink-0 items-start justify-between gap-4 border-b border-border px-6 py-4">
                <div className="flex flex-col gap-0.5">
                  <DialogPrimitive.Title className="text-[18px] font-semibold">
                    Active reservations
                  </DialogPrimitive.Title>
                  <DialogPrimitive.Description className="text-[13px] text-muted-foreground">
                    {product?.name} · Available {product?.availableStock ?? 0} · Reserved{' '}
                    {product?.reservedStock ?? 0}
                  </DialogPrimitive.Description>
                </div>
                <DialogPrimitive.Close
                  aria-label="Close reservations"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-sm text-muted-foreground hover:bg-surface-subtle hover:text-foreground ei-focus-ring"
                >
                  <X className="h-4 w-4" />
                </DialogPrimitive.Close>
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-4">
                {loading ? (
                  <div className="flex flex-col gap-2.5">
                    <Skeleton className="h-16 w-full" />
                    <Skeleton className="h-16 w-full" />
                  </div>
                ) : error ? (
                  <ErrorState title="Could not load reservations" description={error} />
                ) : reservations.length === 0 ? (
                  <EmptyState
                    icon={Clock}
                    title="No active reservations"
                    description="No pending sales are currently holding stock for this product."
                    className="border-0 bg-transparent"
                  />
                ) : (
                  <ul className="flex flex-col gap-2.5">
                    {reservations.map((r) => (
                      <li
                        key={r.saleId}
                        className="flex items-center justify-between gap-3 rounded-md border border-border p-3"
                      >
                        <div className="flex min-w-0 flex-col gap-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[13px] font-semibold tabular-nums">
                              Sale #{r.saleId}
                            </span>
                            <Badge variant="neutral">
                              {r.paymentMethod === 'UPI' ? (
                                <QrCode className="h-3 w-3" />
                              ) : (
                                <Banknote className="h-3 w-3" />
                              )}
                              <span>{r.paymentMethod || '—'}</span>
                            </Badge>
                          </div>
                          <p className="text-[12px] text-muted-foreground tabular-nums">
                            {r.quantity} unit(s) · {formatCurrency(r.amount)} · {formatTime(r.createdAt)}
                          </p>
                        </div>

                        <Button asChild variant="outline" size="sm">
                          <Link to={`/sales/${r.saleId}/payment`} onClick={onClose}>
                            <span>Open</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </DialogPrimitive.Content>
          </>
        )}
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

export default ProductReservationsDrawer
