import { useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'
import { REVEAL_DEFAULTS } from './motionConfig'
import { usePrefersReducedMotion } from './usePrefersReducedMotion'

/**
 * One-shot IntersectionObserver scroll reveal strictly for the public Landing page.
 * Drives CSS via data-reveal-state directly on the DOM node (zero re-renders on scroll).
 * Elements already inside the viewport on mount stay immediately visible.
 * Respects prefers-reduced-motion and degrades gracefully without IntersectionObserver.
 */
function Reveal({
  as = 'div',
  direction = 'up',
  delay = 0,
  duration = REVEAL_DEFAULTS.durationMs,
  threshold = REVEAL_DEFAULTS.threshold,
  rootMargin = REVEAL_DEFAULTS.rootMargin,
  className,
  style,
  children,
  ...rest
}) {
  const Component = as
  const ref = useRef(null)
  const prefersReducedMotion = usePrefersReducedMotion()

  useEffect(() => {
    const node = ref.current
    if (!node) return undefined

    if (prefersReducedMotion || typeof IntersectionObserver === 'undefined') {
      node.dataset.revealState = 'visible'
      return undefined
    }

    const rect = node.getBoundingClientRect()
    const viewportHeight = window.innerHeight || document.documentElement.clientHeight || 0
    if (rect.top < viewportHeight * 0.96) {
      node.dataset.revealState = 'visible'
      return undefined
    }

    node.dataset.revealState = 'hidden'

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            node.dataset.revealState = 'visible'
            observer.disconnect()
            break
          }
        }
      },
      { threshold, rootMargin },
    )

    observer.observe(node)
    return () => {
      observer.disconnect()
      node.dataset.revealState = 'visible'
    }
  }, [prefersReducedMotion, threshold, rootMargin])

  return (
    <Component
      ref={ref}
      data-reveal-state="visible"
      data-reveal-dir={direction}
      className={cn('ei-reveal', className)}
      style={{
        '--reveal-delay': `${delay}ms`,
        '--reveal-duration': `${duration}ms`,
        ...style,
      }}
      {...rest}
    >
      {children}
    </Component>
  )
}

export { Reveal }
