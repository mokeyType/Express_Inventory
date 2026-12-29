import { useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'
import { ProductPreview } from '../ProductPreview'
import { usePrefersReducedMotion } from './usePrefersReducedMotion'

const MAX_TILT_DEG = 2.5

/**
 * Desktop-only interactive wrapper around the existing ProductPreview component.
 * Uses direct DOM transforms via requestAnimationFrame (zero React re-renders per pointer move).
 * Automatically disabled on touch devices and when prefers-reduced-motion is enabled.
 */
function InteractiveProductPreview({ maxTilt = MAX_TILT_DEG, className, ...previewProps }) {
  const containerRef = useRef(null)
  const frameRef = useRef(null)
  const prefersReducedMotion = usePrefersReducedMotion()

  useEffect(() => {
    const node = containerRef.current
    if (!node || prefersReducedMotion) return undefined

    const isFinePointer =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(hover: hover) and (pointer: fine)').matches

    if (!isFinePointer) return undefined

    const resetTransform = () => {
      if (frameRef.current !== null) {
        window.cancelAnimationFrame(frameRef.current)
        frameRef.current = null
      }
      node.dataset.tilting = 'false'
      node.style.transform = ''
    }

    const handlePointerMove = (event) => {
      if (event.pointerType !== 'mouse') return

      const rect = node.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) return

      const x = Math.min(Math.max((event.clientX - rect.left) / rect.width, 0), 1)
      const y = Math.min(Math.max((event.clientY - rect.top) / rect.height, 0), 1)

      const rotateY = (x - 0.5) * 2 * maxTilt
      const rotateX = (0.5 - y) * 2 * maxTilt

      if (frameRef.current !== null) {
        window.cancelAnimationFrame(frameRef.current)
      }

      frameRef.current = window.requestAnimationFrame(() => {
        node.dataset.tilting = 'true'
        node.style.setProperty('--tilt-gx', `${(x * 100).toFixed(1)}%`)
        node.style.setProperty('--tilt-gy', `${(y * 100).toFixed(1)}%`)
        node.style.transform = `perspective(1200px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateZ(0)`
        frameRef.current = null
      })
    }

    node.addEventListener('pointermove', handlePointerMove, { passive: true })
    node.addEventListener('pointerleave', resetTransform)
    node.addEventListener('pointercancel', resetTransform)

    return () => {
      resetTransform()
      node.removeEventListener('pointermove', handlePointerMove)
      node.removeEventListener('pointerleave', resetTransform)
      node.removeEventListener('pointercancel', resetTransform)
    }
  }, [maxTilt, prefersReducedMotion])

  return (
    <div className={cn('ei-preview-stage', className)}>
      <div ref={containerRef} data-tilting="false" className="ei-preview-tilt">
        <ProductPreview {...previewProps} />
        <div aria-hidden="true" className="ei-preview-sheen" />
      </div>
    </div>
  )
}

export { InteractiveProductPreview }
