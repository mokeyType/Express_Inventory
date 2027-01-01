import { useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'
import { usePrefersReducedMotion } from './usePrefersReducedMotion'

/**
 * Reusable ambient grid and emerald radial glow layer for the public Landing page.
 * - variant="page": single continuous 44px grid spanning all <main> sections, with an
 *   optional desktop-only cursor-following emerald glow (zero React re-renders).
 * - variant="hero" / "cta": restrained emerald radial glows layered over the continuous grid.
 * Strictly decorative (aria-hidden, pointer-events-none), CSS gradients only.
 */
function MotionBackground({ variant = 'hero', className }) {
  const reducedMotion = usePrefersReducedMotion()
  const glowRef = useRef(null)

  useEffect(() => {
    if (variant !== 'page' || reducedMotion) return undefined
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined

    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    if (!canHover) return undefined

    const node = glowRef.current
    const container = node?.parentElement?.parentElement
    if (!node || !container) return undefined

    let frameId = null
    let pendingX = 0
    let pendingY = 0

    const updateGlow = () => {
      frameId = null
      node.style.setProperty('--cursor-x', `${pendingX}px`)
      node.style.setProperty('--cursor-y', `${pendingY}px`)
      node.dataset.active = 'true'
    }

    const handleMove = (event) => {
      const rect = container.getBoundingClientRect()
      pendingX = event.clientX - rect.left
      pendingY = event.clientY - rect.top
      if (frameId === null) {
        frameId = window.requestAnimationFrame(updateGlow)
      }
    }

    const handleLeave = () => {
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId)
        frameId = null
      }
      node.dataset.active = 'false'
    }

    container.addEventListener('pointermove', handleMove, { passive: true })
    container.addEventListener('pointerleave', handleLeave, { passive: true })

    return () => {
      if (frameId !== null) window.cancelAnimationFrame(frameId)
      container.removeEventListener('pointermove', handleMove)
      container.removeEventListener('pointerleave', handleLeave)
    }
  }, [variant, reducedMotion])

  if (variant === 'page') {
    return (
      <div
        aria-hidden="true"
        className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}
      >
        <div className="ei-landing-grid-continuous absolute inset-0" />
        <div
          ref={glowRef}
          data-active="false"
          className="ei-landing-cursor-glow absolute inset-0"
        />
      </div>
    )
  }

  if (variant === 'cta') {
    return (
      <div
        aria-hidden="true"
        className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}
      >
        <div className="ei-landing-glow-cta absolute inset-0" />
      </div>
    )
  }

  if (variant === 'showcase') {
    return (
      <div
        aria-hidden="true"
        className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}
      >
        <div className="ei-landing-glow-showcase absolute inset-0" />
      </div>
    )
  }

  return (
    <div
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}
    >
      <div className="ei-landing-glow-hero absolute inset-x-0 bottom-0 top-12" />
    </div>
  )
}

export { MotionBackground }
