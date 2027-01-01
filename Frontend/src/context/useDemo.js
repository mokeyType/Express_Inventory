import { useContext } from 'react'
import DemoContext from './DemoContextInstance'

export function useDemo() {
  const ctx = useContext(DemoContext)
  if (!ctx) {
    throw new Error('useDemo must be used within a DemoProvider')
  }
  return ctx
}
