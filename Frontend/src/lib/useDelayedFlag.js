import { useEffect, useState } from 'react'

/**
 * Returns true only after `active` stays true continuously for `delayMs`.
 * Resets safely in the timer callback so no synchronous setState runs in the effect body.
 */
export function useDelayedFlag(active, delayMs = 4500) {
  const [shown, setShown] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setShown(Boolean(active))
    }, active ? delayMs : 0)

    return () => window.clearTimeout(timer)
  }, [active, delayMs])

  return active ? shown : false
}
