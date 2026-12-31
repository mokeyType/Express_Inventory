import { useContext } from 'react'
import { PendingSalesContext } from './PendingSalesContextInstance'

export function usePendingSales() {
  return useContext(PendingSalesContext)
}
