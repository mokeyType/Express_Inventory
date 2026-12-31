import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Banknote,
  CheckCircle2,
  Loader2,
  QrCode,
  RefreshCw,
  Repeat,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Checkbox,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  ErrorState,
  Input,
  Label,
  Skeleton,
} from '@/components/ui'
import { formatCurrency } from '@/lib/formatters'
import { isAbortError, salesService } from '@/services/salesService'
import { usePendingSales } from '@/context/usePendingSales'

function SalePaymentPage() {
  const { saleId } = useParams()
  const { refreshSummary } = usePendingSales()

  const [sale, setSale] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  // Confirm state
  const [paymentVerified, setPaymentVerified] = useState(false)
  const [txnRef, setTxnRef] = useState('')
  const [cashReceived, setCashReceived] = useState('')

  // Dialogs & mutations
  const [cancelOpen, setCancelOpen] = useState(false)
  const [switchOpen, setSwitchOpen] = useState(false)
  const [confirmNoPayment, setConfirmNoPayment] = useState(false)
  const [mutating, setMutating] = useState(false)
  const [actionError, setActionError] = useState('')

  const reloadSale = useCallback(() => {
    setRefreshKey((k) => k + 1)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      setLoading(true)
      setLoadError('')
      try {
        const data = await salesService.getSaleById(saleId, { signal: controller.signal })
        setSale(data)
      } catch (err) {
        if (!isAbortError(err)) {
          setLoadError(err?.message || 'Unable to load sale details.')
        }
      } finally {
        setLoading(false)
      }
    }
    load()
    return () => controller.abort()
  }, [saleId, refreshKey])

  const handleConfirm = async () => {
    if (!sale || mutating || !paymentVerified) return
    setMutating(true)
    setActionError('')
    try {
      const payload = {
        paymentReceived: true,
        transactionReference:
          sale.paymentMethod === 'UPI' && txnRef.trim() ? txnRef.trim() : null,
      }
      const updated = await salesService.confirmSale(sale.saleId, payload)
      setSale(updated)
      setPaymentVerified(false)
      refreshSummary()
      toast.success('Payment confirmed and sale completed')
    } catch (err) {
      setActionError(err?.message || 'Unable to confirm payment. Retry or refresh sale status.')
      // Refresh status in case another tab completed or cancelled it
      if (err?.cause?.response?.status === 409) {
        reloadSale()
        refreshSummary()
      }
    } finally {
      setMutating(false)
    }
  }

  const handleCancel = async () => {
    if (!sale || mutating) return
    setMutating(true)
    setActionError('')
    try {
      const updated = await salesService.cancelSale(sale.saleId)
      setSale(updated)
      setCancelOpen(false)
      refreshSummary()
      toast.success('Sale cancelled and reserved stock restored')
    } catch (err) {
      setActionError(err?.message || 'Unable to cancel sale.')
      setCancelOpen(false)
      if (err?.cause?.response?.status === 409) {
        reloadSale()
        refreshSummary()
      }
    } finally {
      setMutating(false)
    }
  }

  const handleSwitchMethod = async () => {
    if (!sale || mutating) return
    const targetMethod = sale.paymentMethod === 'UPI' ? 'CASH' : 'UPI'
    if (sale.paymentMethod === 'UPI' && !confirmNoPayment) {
      setActionError('Confirm that no UPI payment has been received before switching to Cash.')
      return
    }

    setMutating(true)
    setActionError('')
    try {
      const updated = await salesService.switchPaymentMethod(sale.saleId, {
        paymentMethod: targetMethod,
        confirmNoPaymentReceived: sale.paymentMethod === 'UPI' ? true : undefined,
      })
      setSale(updated)
      setSwitchOpen(false)
      setConfirmNoPayment(false)
      setPaymentVerified(false)
      setTxnRef('')
      refreshSummary()
      toast.success(`Switched payment method to ${targetMethod}`)
    } catch (err) {
      setActionError(err?.message || 'Unable to switch payment method.')
    } finally {
      setMutating(false)
    }
  }

  if (loading) {
    return (
      <div className="mx-auto flex max-w-4xl flex-col gap-5">
        <Skeleton className="h-9 w-52" />
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Skeleton className="h-80 w-full" />
          <Skeleton className="h-80 w-full" />
        </div>
      </div>
    )
  }

  if (loadError || !sale) {
    return (
      <div className="mx-auto max-w-2xl py-6">
        <ErrorState
          title="Unable to load sale"
          description={loadError || 'Sale not found.'}
          onRetry={reloadSale}
        />
      </div>
    )
  }

  const isPending = sale.status === 'PENDING'
  const isCompleted = sale.status === 'COMPLETED'
  const isCancelled = sale.status === 'CANCELLED'
  const isUpi = sale.paymentMethod === 'UPI'
  const totalAmount = Number(sale.totalAmount ?? 0)
  const parsedCash = Number(cashReceived)
  const changeAmount =
    cashReceived !== '' && Number.isFinite(parsedCash) ? parsedCash - totalAmount : null

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="ei-page-heading tabular-nums">Sale #{sale.saleId}</h1>
            <Badge
              variant={isCompleted ? 'success' : isCancelled ? 'error' : 'warning'}
              dot
            >
              {sale.status}
            </Badge>
            {sale.paymentMethod && (
              <Badge variant="neutral">
                {isUpi ? <QrCode className="h-3 w-3" /> : <Banknote className="h-3 w-3" />}
                <span>{sale.paymentMethod}</span>
              </Badge>
            )}
          </div>
          <p className="text-[13px] text-muted-foreground">
            Reference: <span className="font-mono">{sale.saleReference || `EI${sale.saleId}`}</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={reloadSale} disabled={mutating}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Refresh</span>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link to="/pending-sales">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Pending sales</span>
            </Link>
          </Button>
        </div>
      </div>

      {actionError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-md border border-error-border bg-error-subtle px-4 py-3 text-[13px] text-error"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div className="flex flex-col gap-1">
            <span>{actionError}</span>
            {isPending && (
              <span className="text-[12px] text-foreground/80">
                Stock remains reserved. Do not ask the customer to pay again — retry confirmation or
                refresh status.
              </span>
            )}
          </div>
        </div>
      )}

      {/* Stage 4: Terminal COMPLETED result */}
      {isCompleted && (
        <Card className="border-success-border bg-success-subtle/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-success">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              <span>Sale completed</span>
            </CardTitle>
            <CardDescription>
              Payment has been manually confirmed and reserved inventory has been consumed.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <dl className="grid grid-cols-1 gap-4 text-[13px] sm:grid-cols-3">
              <div>
                <dt className="text-muted-foreground">Total amount</dt>
                <dd className="text-[20px] font-semibold text-foreground tabular-nums">
                  {formatCurrency(totalAmount, { maximumFractionDigits: 2 })}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Payment method</dt>
                <dd className="font-medium text-foreground">{sale.paymentMethod || 'Legacy'}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Transaction reference</dt>
                <dd className="font-mono text-foreground">
                  {sale.payment?.transactionReference || '—'}
                </dd>
              </div>
            </dl>
            <div className="flex flex-wrap gap-2">
              <Button asChild>
                <Link to="/sales">New sale</Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/payments">Payment history</Link>
              </Button>
              <Button asChild variant="ghost">
                <Link to="/dashboard#sales-history">Sales history</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Stage 4: Terminal CANCELLED result */}
      {isCancelled && (
        <Card className="border-error-border bg-error-subtle/25">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-error">
              <XCircle className="h-5 w-5" aria-hidden="true" />
              <span>Sale cancelled</span>
            </CardTitle>
            <CardDescription>
              Reserved stock has been restored to available inventory. No payment record was created.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {sale.payeeUpiId && (
              <div className="flex items-start gap-2 rounded-sm border border-warning-border bg-warning-subtle px-3 py-2 text-[12px] text-foreground">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
                <span>
                  A UPI QR was issued for this sale. Cancelling does not stop external UPI
                  transfers — if money was received, handle fulfilment or refund manually.
                </span>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <Button asChild>
                <Link to="/sales">Back to New sale</Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/pending-sales">Pending sales</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        {/* Left: Payment collection & manual confirmation */}
        {isPending && (
          <Card className="lg:col-span-7">
            <CardHeader>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <CardTitle>{isUpi ? 'Collect UPI payment' : 'Collect cash payment'}</CardTitle>
                  <CardDescription>
                    Stock is safely reserved until you confirm payment or cancel.
                  </CardDescription>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={mutating}
                  onClick={() => {
                    setConfirmNoPayment(false)
                    setActionError('')
                    setSwitchOpen(true)
                  }}
                >
                  <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Switch to {isUpi ? 'Cash' : 'UPI'}</span>
                </Button>
              </div>
            </CardHeader>

            <CardContent className="flex flex-col gap-5">
              <div className="rounded-md border border-border bg-surface-subtle/60 p-4 text-center">
                <p className="text-[12px] text-muted-foreground">Authoritative total payable</p>
                <p className="mt-1 text-[32px] font-semibold tracking-tight text-foreground tabular-nums">
                  {formatCurrency(totalAmount, { maximumFractionDigits: 2 })}
                </p>
              </div>

              {isUpi ? (
                <div className="flex flex-col items-center gap-4">
                  {sale.upiUri ? (
                    <div className="rounded-md border border-border bg-white p-4">
                      <QRCodeSVG value={sale.upiUri} size={200} level="M" includeMargin />
                    </div>
                  ) : (
                    <p className="text-[13px] text-error">
                      UPI URI unavailable. Check your payment settings or switch to Cash.
                    </p>
                  )}

                  <div className="grid w-full grid-cols-1 gap-2 rounded-md border border-border p-3 text-[13px] sm:grid-cols-2">
                    <div>
                      <span className="text-muted-foreground">Payee name:</span>{' '}
                      <span className="font-medium text-foreground">{sale.payeeName || '—'}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">UPI ID:</span>{' '}
                      <span className="font-mono font-medium text-foreground">
                        {sale.payeeUpiId || '—'}
                      </span>
                    </div>
                  </div>

                  <p className="text-[12px] leading-relaxed text-muted-foreground">
                    Ask the customer to scan and pay directly to your UPI account. The app cannot
                    automatically verify payment or prevent amount edits — check your bank or UPI
                    app before confirming.
                  </p>

                  <div className="flex w-full flex-col gap-1.5">
                    <Label htmlFor="txn-ref">UPI transaction reference (optional)</Label>
                    <Input
                      id="txn-ref"
                      value={txnRef}
                      maxLength={100}
                      disabled={mutating}
                      onChange={(e) => setTxnRef(e.target.value)}
                      placeholder="e.g. 632819273641"
                      className="font-mono"
                    />
                    <span className="text-[12px] text-muted-foreground">
                      Prevent duplicate reuse within your store (not bank-verified).
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  <p className="text-[13px] text-muted-foreground">
                    Collect the full amount in cash before confirming this sale.
                  </p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="cash-received">Cash received (optional calculator)</Label>
                      <Input
                        id="cash-received"
                        type="number"
                        min="0"
                        step="0.01"
                        value={cashReceived}
                        onChange={(e) => setCashReceived(e.target.value)}
                        placeholder={totalAmount.toFixed(2)}
                        className="tabular-nums"
                      />
                    </div>
                    <div className="flex flex-col justify-end rounded-md border border-border bg-surface-subtle/50 px-3 py-2">
                      <span className="text-[12px] text-muted-foreground">Change to return</span>
                      <span
                        className={
                          changeAmount !== null && changeAmount < 0
                            ? 'text-[18px] font-semibold text-error tabular-nums'
                            : 'text-[18px] font-semibold text-foreground tabular-nums'
                        }
                      >
                        {changeAmount === null
                          ? '—'
                          : formatCurrency(Math.max(0, changeAmount), { maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-start gap-2.5 rounded-md border border-border bg-surface-subtle/40 p-3">
                <Checkbox
                  id="verify-payment"
                  checked={paymentVerified}
                  onCheckedChange={(checked) => setPaymentVerified(Boolean(checked))}
                  disabled={mutating}
                  className="mt-0.5"
                />
                <Label htmlFor="verify-payment" className="cursor-pointer text-[13px] leading-snug">
                  I have verified that the full payment has been received.
                </Label>
              </div>

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
                <Button
                  variant="destructive-outline"
                  disabled={mutating}
                  onClick={() => setCancelOpen(true)}
                >
                  Cancel sale
                </Button>
                <Button disabled={mutating || !paymentVerified} onClick={handleConfirm}>
                  {mutating && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  <span>{mutating ? 'Confirming…' : 'Confirm payment'}</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Right: Immutable price-snapshotted sale items */}
        <Card className={isPending ? 'lg:col-span-5' : 'lg:col-span-12'}>
          <CardHeader>
            <CardTitle>Reserved items ({sale.itemCount})</CardTitle>
            <CardDescription>
              Prices are snapshotted from initiation and do not change if catalog prices update.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <ul className="divide-y divide-border">
              {(sale.items || []).map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 py-2.5 text-[13px]">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{item.productName}</p>
                    <p className="text-[12px] text-muted-foreground tabular-nums">
                      {item.quantity} × {formatCurrency(item.price, { maximumFractionDigits: 2 })}
                    </p>
                  </div>
                  <span className="shrink-0 font-medium text-foreground tabular-nums">
                    {formatCurrency(item.amount, { maximumFractionDigits: 2 })}
                  </span>
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between border-t border-border pt-3 text-[15px] font-semibold">
              <span>Total</span>
              <span className="tabular-nums">
                {formatCurrency(totalAmount, { maximumFractionDigits: 2 })}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Cancel sale dialog */}
      <Dialog open={cancelOpen} onOpenChange={(open) => !mutating && setCancelOpen(open)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel Sale #{sale.saleId}?</DialogTitle>
            <DialogDescription>
              Reserved stock will be restored to available inventory immediately. This sale will
              remain recorded as cancelled and cannot be reopened.
            </DialogDescription>
          </DialogHeader>
          {isUpi && (
            <div className="flex items-start gap-2 rounded-sm border border-warning-border bg-warning-subtle px-3 py-2.5 text-[13px] text-foreground">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
              <span>
                Check your UPI/bank app first to ensure the customer has <strong>not</strong> already
                transferred the payment. Cancelling here does not cancel an external UPI transfer.
              </span>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelOpen(false)} disabled={mutating}>
              Keep pending
            </Button>
            <Button variant="destructive" onClick={handleCancel} disabled={mutating}>
              {mutating && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>Confirm cancellation</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Switch payment method dialog */}
      <Dialog open={switchOpen} onOpenChange={(open) => !mutating && setSwitchOpen(open)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Switch to {isUpi ? 'Cash' : 'UPI'}?</DialogTitle>
            <DialogDescription>
              Your reserved items and total amount ({formatCurrency(totalAmount)}) stay unchanged.
            </DialogDescription>
          </DialogHeader>
          {actionError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-sm border border-error-border bg-error-subtle px-3 py-2 text-[13px] text-error"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{actionError}</span>
            </div>
          )}
          {isUpi && (
            <div className="flex flex-col gap-3">
              <div className="flex items-start gap-2 rounded-sm border border-warning-border bg-warning-subtle px-3 py-2.5 text-[13px] text-foreground">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
                <span>
                  The previously displayed UPI QR code may still be payable externally. Verify no
                  UPI payment was received before switching to Cash.
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <Checkbox
                  id="confirm-no-upi"
                  checked={confirmNoPayment}
                  onCheckedChange={(checked) => setConfirmNoPayment(Boolean(checked))}
                />
                <Label htmlFor="confirm-no-upi" className="cursor-pointer text-[13px] leading-snug">
                  I have checked my UPI app and confirmed no payment has been received.
                </Label>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setSwitchOpen(false)} disabled={mutating}>
              Cancel
            </Button>
            <Button
              onClick={handleSwitchMethod}
              disabled={mutating || (isUpi && !confirmNoPayment)}
            >
              {mutating && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>Switch to {isUpi ? 'Cash' : 'UPI'}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default SalePaymentPage
