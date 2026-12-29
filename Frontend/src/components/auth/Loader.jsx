import { Loader2 } from 'lucide-react'

/**
 * Minimal, theme-aware loading indicator for session initialization and route lazy loading.
 */
function Loader({ message = 'Loading...' }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-screen w-full flex-col items-center justify-center gap-3 bg-canvas px-4 text-center text-foreground"
    >
      <Loader2 className="h-5 w-5 animate-spin text-primary" aria-hidden="true" />
      <p className="text-[13px] text-muted-foreground">{message}</p>
    </div>
  )
}

export default Loader
