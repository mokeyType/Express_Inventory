import { Minus, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * Compact, accessible quantity stepper with strict positive-integer validation
 * and stock-limit safeguards (backend remains authoritative).
 */
function QuantityInput({
  value,
  max,
  onChange,
  productName = 'item',
  disabled = false,
  className,
}) {
  const numericMax = Math.max(0, Number(max ?? 0))
  const numericValue = Number(value)
  const isAtMin = !Number.isFinite(numericValue) || numericValue <= 1
  const isAtMax = numericMax <= 0 || numericValue >= numericMax

  const handleDecrement = () => {
    if (disabled || isAtMin) return
    onChange(Math.max(1, Math.floor(numericValue) - 1))
  }

  const handleIncrement = () => {
    if (disabled || isAtMax) return
    onChange(Math.min(numericMax, Math.floor(numericValue) + 1))
  }

  const handleInputChange = (event) => {
    const raw = event.target.value
    // Allow temporarily empty input while editing? Wait: pass raw number or clamp cleanly on blur.
    if (raw === '') {
      onChange('')
      return
    }
    if (!/^\d+$/.test(raw)) return
    const parsed = Number(raw)
    if (parsed === 0) {
      onChange(0)
      return
    }
    onChange(parsed)
  }

  const handleBlur = () => {
    const parsed = Number(value)
    if (value === '' || !Number.isFinite(parsed) || !Number.isInteger(parsed) || parsed < 1) {
      onChange(1)
      return
    }
    if (numericMax > 0 && parsed > numericMax) {
      onChange(numericMax)
    }
  }

  return (
    <div
      className={cn(
        'inline-flex h-8 items-center rounded-sm border border-border bg-surface',
        disabled && 'opacity-60',
        className,
      )}
    >
      <button
        type="button"
        onClick={handleDecrement}
        disabled={disabled || isAtMin}
        aria-label={`Decrease quantity for ${productName}`}
        className="inline-flex h-full w-7 items-center justify-center rounded-l-sm text-muted-foreground ei-transition hover:bg-surface-subtle hover:text-foreground ei-focus-ring disabled:pointer-events-none disabled:opacity-40"
      >
        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      <input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        value={value}
        onChange={handleInputChange}
        onBlur={handleBlur}
        disabled={disabled}
        aria-label={`Quantity for ${productName}`}
        aria-invalid={
          value === '' ||
          !Number.isInteger(Number(value)) ||
          Number(value) < 1 ||
          (numericMax > 0 && Number(value) > numericMax)
        }
        className="h-full w-9 border-x border-border bg-transparent text-center text-[13px] font-medium text-foreground tabular-nums focus:outline-none focus-visible:bg-primary-subtle/40"
      />

      <button
        type="button"
        onClick={handleIncrement}
        disabled={disabled || isAtMax}
        title={isAtMax && numericMax > 0 ? `Max stock available (${numericMax})` : undefined}
        aria-label={`Increase quantity for ${productName}`}
        className="inline-flex h-full w-7 items-center justify-center rounded-r-sm text-muted-foreground ei-transition hover:bg-surface-subtle hover:text-foreground ei-focus-ring disabled:pointer-events-none disabled:opacity-40"
      >
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  )
}

export default QuantityInput
