import { Banknote, Box, CheckCircle2, Lock, QrCode, ShoppingCart } from 'lucide-react'
import { Badge } from '@/components/ui'

/**
 * Isolated frontend-only sample data previews displayed during sales, stock reservation,
 * and payment tour steps. Never generates payable UPI QR codes or touches API state.
 */
export function DemoPreviewCard({ mode }) {
  return (
    <aside
      aria-label="Demo Preview — Sample Data"
      className="driver-allowed-element ei-demo-preview fixed bottom-16 right-4 hidden w-[290px] flex-col gap-3 rounded-md border border-border bg-surface p-3.5 text-foreground shadow-dialog xl:flex"
    >
      <div className="flex items-center justify-between gap-2 border-b border-border pb-2">
        <span className="text-[12px] font-semibold text-foreground">
          {mode === 'sales'
            ? 'Sample Cart Preview'
            : mode === 'reservation'
              ? 'Stock Reservation Example'
              : 'Payment Checkout Example'}
        </span>
        <Badge variant="warning" className="px-1.5 py-0 text-[10px]">
          Demo Preview
        </Badge>
      </div>

      {mode === 'sales' && (
        <div className="flex flex-col gap-2 text-[12px]">
          <div className="flex items-center justify-between rounded-sm border border-border bg-surface-subtle px-2.5 py-2">
            <div className="flex min-w-0 items-center gap-2">
              <ShoppingCart className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
              <span className="truncate font-medium">Sample Headphones</span>
            </div>
            <span className="tabular-nums text-muted-foreground">2 × ₹1,200</span>
          </div>
          <div className="flex items-center justify-between px-1 font-medium">
            <span className="text-muted-foreground">Sample total</span>
            <span className="tabular-nums text-foreground">₹2,400.00</span>
          </div>
          <p className="text-[11px] leading-snug text-muted-foreground">
            Sample data shown for illustration. No real product or sale is created.
          </p>
        </div>
      )}

      {mode === 'reservation' && (
        <div className="flex flex-col gap-2.5 text-[12px]">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Box className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
            <span>Sample item: USB-C Cable (10 total)</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-sm border border-success-border bg-success-subtle px-2.5 py-2">
              <span className="block text-[10px] font-medium text-success">Available</span>
              <span className="text-[16px] font-semibold tabular-nums text-foreground">7</span>
            </div>
            <div className="rounded-sm border border-warning-border bg-warning-subtle px-2.5 py-2">
              <span className="flex items-center gap-1 text-[10px] font-medium text-warning">
                <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                Reserved
              </span>
              <span className="text-[16px] font-semibold tabular-nums text-foreground">3</span>
            </div>
          </div>
          <p className="text-[11px] leading-snug text-muted-foreground">
            Sample data: 3 units are held during checkout. Confirm completes the sale; cancel
            returns them to available.
          </p>
        </div>
      )}

      {mode === 'payment' && (
        <div className="flex flex-col gap-2.5 text-[12px]">
          <div className="grid grid-cols-2 gap-2">
            <div className="flex items-center gap-1.5 rounded-sm border border-border bg-surface-subtle px-2.5 py-1.5">
              <Banknote className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span className="font-medium">Cash</span>
            </div>
            <div className="flex items-center gap-1.5 rounded-sm border border-primary bg-primary-subtle px-2.5 py-1.5 text-primary">
              <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="font-medium">UPI</span>
            </div>
          </div>

          <div className="flex flex-col items-center gap-1.5 rounded-sm border border-dashed border-border-strong bg-surface-subtle py-3 text-center">
            <QrCode className="h-12 w-12 text-muted-foreground/60" aria-hidden="true" />
            <span className="text-[11px] font-medium text-foreground">
              Sample QR placeholder (Non-payable)
            </span>
            <span className="text-[10px] text-muted-foreground">
              Sample amount: ₹2,400.00
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-success" aria-hidden="true" />
            <span>Manually verify receipt before confirming.</span>
          </div>
        </div>
      )}
    </aside>
  )
}
