import { useState } from 'react'
import { Banknote, CheckCircle2, QrCode } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * Isolated checkout demonstration supporting Cash and UPI mode switching.
 * Renders a purely decorative SVG illustration (NEVER a scannable/payable UPI QR code).
 */
function PaymentPreview({ sampleAmount = 480 }) {
  const [method, setMethod] = useState('UPI')
  const [confirmed, setConfirmed] = useState(false)

  const handleMethodChange = (next) => {
    setMethod(next)
    setConfirmed(false)
  }

  return (
    <div
      data-no-swipe
      className="flex h-full flex-col rounded-md border border-border bg-surface p-4 text-foreground"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <p className="text-[13px] font-semibold text-foreground">Checkout</p>
          <p className="text-[11px] text-muted-foreground">Demo preview · Non-payable</p>
        </div>
        <span className="rounded-sm border border-warning-border bg-warning-subtle px-2 py-0.5 text-[10px] font-semibold text-warning">
          Sample only
        </span>
      </div>

      {/* Amount summary */}
      <div className="mb-3 rounded-sm border border-border bg-canvas px-3 py-2.5 text-center">
        <span className="block text-[11px] text-muted-foreground">Amount payable</span>
        <span className="text-[22px] font-semibold tabular-nums text-foreground">
          ₹{Number(sampleAmount).toLocaleString('en-IN')}.00
        </span>
      </div>

      {/* Method switcher */}
      <div className="mb-3 grid grid-cols-2 gap-2" role="group" aria-label="Sample payment method">
        <button
          type="button"
          onClick={() => handleMethodChange('CASH')}
          className={cn(
            'flex h-9 items-center justify-center gap-1.5 rounded-sm border text-[12px] font-medium transition-colors',
            method === 'CASH'
              ? 'border-primary bg-primary-subtle text-primary'
              : 'border-border bg-surface text-muted-foreground hover:text-foreground',
          )}
        >
          <Banknote className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Cash Payment</span>
        </button>

        <button
          type="button"
          onClick={() => handleMethodChange('UPI')}
          className={cn(
            'flex h-9 items-center justify-center gap-1.5 rounded-sm border text-[12px] font-medium transition-colors',
            method === 'UPI'
              ? 'border-primary bg-primary-subtle text-primary'
              : 'border-border bg-surface text-muted-foreground hover:text-foreground',
          )}
        >
          <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
          <span>UPI Payment</span>
        </button>
      </div>

      {/* Method preview area */}
      <div className="flex flex-1 flex-col items-center justify-center rounded-sm border border-dashed border-border-strong bg-surface-subtle/60 px-3 py-4 text-center">
        {method === 'UPI' ? (
          <>
            <div className="mb-2 flex h-20 w-20 items-center justify-center rounded-md border border-border bg-surface">
              <QrCode className="h-14 w-14 text-foreground/40" strokeWidth={1.5} aria-hidden="true" />
            </div>
            <p className="text-[12px] font-medium text-foreground">
              Demonstration QR illustration
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Not scannable · No real UPI ID used
            </p>
          </>
        ) : (
          <>
            <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-primary-subtle text-primary">
              <Banknote className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="text-[12px] font-medium text-foreground">
              Collect cash at the counter
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Confirm manually after receiving payment
            </p>
          </>
        )}
      </div>

      <button
        type="button"
        onClick={() => setConfirmed((prev) => !prev)}
        className={cn(
          'mt-3 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-sm border text-[12px] font-medium transition-colors',
          confirmed
            ? 'border-success-border bg-success-subtle text-success'
            : 'border-primary bg-primary text-primary-foreground hover:bg-primary-hover',
        )}
      >
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{confirmed ? 'Sample payment marked confirmed' : 'Preview manual confirmation'}</span>
      </button>
    </div>
  )
}

export { PaymentPreview }
