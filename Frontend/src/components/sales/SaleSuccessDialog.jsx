import { useNavigate } from 'react-router-dom'
import { CheckCircle2 } from 'lucide-react'
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui'
import { formatCurrency, formatDate, formatTime } from '@/lib/formatters'

/**
 * Clean post-submission confirmation displaying real transaction data returned by the backend.
 */
function SaleSuccessDialog({ sale, onCreateAnother }) {
  const navigate = useNavigate()
  const isOpen = Boolean(sale)

  const handleViewHistory = () => {
    onCreateAnother()
    navigate('/dashboard#sales-history')
  }

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onCreateAnother()
      }}
    >
      <DialogContent className="sm:max-w-[420px]">
        {sale && (
          <div className="flex flex-col items-center gap-5 text-center">
            <div className="flex flex-col items-center gap-2">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary-subtle text-primary">
                <CheckCircle2 className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
              </div>
              <DialogTitle className="text-[20px] font-semibold text-foreground">
                Sale completed
              </DialogTitle>
              <DialogDescription className="text-[13px] text-muted-foreground">
                Your sale has been recorded successfully.
              </DialogDescription>
            </div>

            <div className="text-[32px] font-semibold leading-none tracking-[-0.02em] text-primary tabular-nums">
              {formatCurrency(sale.totalAmount, { maximumFractionDigits: 2 })}
            </div>

            <dl className="flex w-full flex-col gap-2.5 border-y border-border py-4 text-[13px]">
              {sale.saleId != null && (
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground">Sale ID</dt>
                  <dd className="font-medium text-foreground tabular-nums">#{sale.saleId}</dd>
                </div>
              )}
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted-foreground">Products</dt>
                <dd className="font-medium text-foreground tabular-nums">{sale.uniqueProducts}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted-foreground">Total quantity</dt>
                <dd className="font-medium text-foreground tabular-nums">
                  {sale.totalQuantity} {sale.totalQuantity === 1 ? 'item' : 'items'}
                </dd>
              </div>
              {sale.saleDate && (
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground">Date</dt>
                  <dd className="font-medium text-foreground tabular-nums">
                    {formatDate(sale.saleDate)}
                    {sale.saleTime ? ` · ${formatTime(sale.saleTime)}` : ''}
                  </dd>
                </div>
              )}
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted-foreground">Inventory</dt>
                <dd className="font-medium text-success">Updated</dd>
              </div>
            </dl>

            <div className="flex w-full flex-col gap-2">
              <Button size="lg" className="w-full" onClick={onCreateAnother}>
                Create another sale
              </Button>
              <Button variant="outline" size="md" className="w-full" onClick={handleViewHistory}>
                View sales history
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

export default SaleSuccessDialog
