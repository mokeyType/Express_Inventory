import { useRef } from 'react'
import { cn } from '@/lib/utils'

const DIGITS = 6

/**
 * Accessible 6-digit OTP input supporting auto-advance, backspace navigation, and full paste.
 */
function OtpInput({ value = '', onChange, disabled = false }) {
  const inputsRef = useRef([])
  const chars = Array.from({ length: DIGITS }, (_, i) => value[i] || '')

  const focusIndex = (index) => {
    const target = inputsRef.current[Math.max(0, Math.min(DIGITS - 1, index))]
    target?.focus()
  }

  const updateValue = (nextChars) => {
    onChange(nextChars.join('').slice(0, DIGITS))
  }

  const handleChange = (index, event) => {
    const cleaned = event.target.value.replace(/\D/g, '')
    if (!cleaned) {
      const next = [...chars]
      next[index] = ''
      updateValue(next)
      return
    }

    const next = [...chars]
    if (cleaned.length > 1) {
      for (let i = 0; i < cleaned.length && index + i < DIGITS; i += 1) {
        next[index + i] = cleaned[i]
      }
      updateValue(next)
      focusIndex(Math.min(DIGITS - 1, index + cleaned.length))
      return
    }

    next[index] = cleaned
    updateValue(next)
    if (index < DIGITS - 1) {
      focusIndex(index + 1)
    }
  }

  const handleKeyDown = (index, event) => {
    if (event.key === 'Backspace' && !chars[index] && index > 0) {
      const next = [...chars]
      next[index - 1] = ''
      updateValue(next)
      focusIndex(index - 1)
      event.preventDefault()
    } else if (event.key === 'ArrowLeft' && index > 0) {
      focusIndex(index - 1)
      event.preventDefault()
    } else if (event.key === 'ArrowRight' && index < DIGITS - 1) {
      focusIndex(index + 1)
      event.preventDefault()
    }
  }

  const handlePaste = (event) => {
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, DIGITS)
    if (!pasted) return
    event.preventDefault()
    onChange(pasted)
    focusIndex(Math.min(DIGITS - 1, pasted.length))
  }

  return (
    <div
      className="flex items-center gap-2"
      role="group"
      aria-label="6-digit verification code"
      onPaste={handlePaste}
    >
      {chars.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            inputsRef.current[index] = el
          }}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          maxLength={1}
          value={digit}
          disabled={disabled}
          onChange={(e) => handleChange(index, e)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          aria-label={`Digit ${index + 1}`}
          className={cn(
            'h-11 w-11 rounded-sm border border-border bg-surface text-center text-[18px] font-semibold text-foreground tabular-nums',
            'ei-transition ei-focus-ring disabled:opacity-50',
          )}
        />
      ))}
    </div>
  )
}

export { OtpInput }
