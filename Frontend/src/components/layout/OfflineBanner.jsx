import { useEffect, useState } from 'react'
import { WifiOff } from 'lucide-react'

/**
 * Displays a subtle, non-blocking connectivity notice when the browser reports offline.
 * Never assumes backend reachability when online and never auto-resubmits mutations.
 */
function OfflineBanner() {
  const [isOffline, setIsOffline] = useState(
    () => typeof navigator !== 'undefined' && navigator.onLine === false,
  )

  useEffect(() => {
    const handleOffline = () => setIsOffline(true)
    const handleOnline = () => setIsOffline(false)

    window.addEventListener('offline', handleOffline)
    window.addEventListener('online', handleOnline)
    return () => {
      window.removeEventListener('offline', handleOffline)
      window.removeEventListener('online', handleOnline)
    }
  }, [])

  if (!isOffline) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-center gap-2 border-b border-warning-border bg-warning-subtle px-4 py-2 text-[13px] font-medium text-foreground"
    >
      <WifiOff className="h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
      <span>You&apos;re offline. Some features may be unavailable.</span>
    </div>
  )
}

export { OfflineBanner }
