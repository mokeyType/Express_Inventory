import { createContext } from 'react'

export const DEFAULT_PENDING_SUMMARY = {
  pendingCount: 0,
  pendingAmount: 0,
  overdueCount: 0,
  oldestCreatedAt: null,
}

export const PendingSalesContext = createContext({
  summary: DEFAULT_PENDING_SUMMARY,
  loading: false,
  refreshSummary: async () => {},
})
