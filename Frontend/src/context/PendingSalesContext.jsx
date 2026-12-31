import { useCallback, useEffect, useRef, useState } from 'react'
import { useAuth } from './useAuth'
import { isAbortError, salesService } from '@/services/salesService'
import { DEFAULT_PENDING_SUMMARY, PendingSalesContext } from './PendingSalesContextInstance'

const POLL_INTERVAL_MS = 60_000

export function PendingSalesProvider({ children }) {
  const { isAuthenticated } = useAuth()
  const [summary, setSummary] = useState(DEFAULT_PENDING_SUMMARY)
  const [loading, setLoading] = useState(false)
  const abortRef = useRef(null)

  const refreshSummary = useCallback(async () => {
    if (!isAuthenticated) {
      setSummary(DEFAULT_PENDING_SUMMARY)
      return
    }

    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setLoading(true)
    try {
      const data = await salesService.getPendingSummary({ signal: controller.signal })
      setSummary({
        pendingCount: Number(data?.pendingCount ?? 0),
        pendingAmount: Number(data?.pendingAmount ?? 0),
        overdueCount: Number(data?.overdueCount ?? 0),
        oldestCreatedAt: data?.oldestCreatedAt ?? null,
      })
    } catch (error) {
      if (!isAbortError(error)) {
        // Keep last known summary during transient polling hiccups
      }
    } finally {
      if (abortRef.current === controller) {
        setLoading(false)
      }
    }
  }, [isAuthenticated])

  useEffect(() => {
    if (!isAuthenticated) {
      abortRef.current?.abort()
      return undefined
    }

    const initialTimer = window.setTimeout(() => {
      refreshSummary()
    }, 0)

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshSummary()
      }
    }, POLL_INTERVAL_MS)

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        refreshSummary()
      }
    }

    const handleOnline = () => {
      refreshSummary()
    }

    document.addEventListener('visibilitychange', handleVisibility)
    window.addEventListener('online', handleOnline)

    return () => {
      window.clearTimeout(initialTimer)
      window.clearInterval(intervalId)
      abortRef.current?.abort()
      document.removeEventListener('visibilitychange', handleVisibility)
      window.removeEventListener('online', handleOnline)
    }
  }, [isAuthenticated, refreshSummary])

  const effectiveSummary = isAuthenticated ? summary : DEFAULT_PENDING_SUMMARY

  return (
    <PendingSalesContext.Provider value={{ summary: effectiveSummary, loading, refreshSummary }}>
      {children}
    </PendingSalesContext.Provider>
  )
}
