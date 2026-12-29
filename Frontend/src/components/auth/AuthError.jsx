import { AlertCircle } from 'lucide-react'

/**
 * Restrained form-level authentication error banner with screen-reader live announcement.
 */
function AuthError({ message }) {
  if (!message) return null

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="flex items-start gap-2.5 rounded-sm border border-error-border bg-error-subtle px-3 py-2.5 text-[13px] leading-snug text-error"
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
  )
}

export { AuthError }
