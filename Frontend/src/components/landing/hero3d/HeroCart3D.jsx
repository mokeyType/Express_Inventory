import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { usePrefersReducedMotion } from '../motion/usePrefersReducedMotion'

const HeroCartCanvas = lazy(() => import('./HeroCartCanvas'))

class CanvasErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch() {
    this.props.onError?.()
  }

  render() {
    if (this.state.hasError) return null
    return this.props.children
  }
}

/**
 * Checks whether the current device can smoothly render interactive WebGL
 * without sacrificing mobile battery life or frame rate.
 */
function supportsInteractive3D() {
  if (typeof window === 'undefined') return false

  // Reserve live 3D for desktop/tablet fine-pointer viewports; mobile gets the crisp WebP render
  const isWideViewport = window.innerWidth >= 768
  const isFinePointer =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches

  if (!isWideViewport || !isFinePointer) return false

  // Honor low-memory / low-core hints
  if (typeof navigator !== 'undefined') {
    if (typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 2) return false
    if (typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 2) {
      return false
    }
  }

  // Verify WebGL context availability
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    if (!gl) return false
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return true
  } catch {
    return false
  }
}

/**
 * ExpressInventory hero 3D shopping cart showcase.
 * - Immediately paints the optimized Blender-style WebP fallback (zero layout shift / instant LCP).
 * - Lazy-loads the Three.js / React Three Fiber interactive scene only on capable desktop devices.
 * - Completely pauses WebGL rendering when scrolled outside the viewport or tab is hidden.
 * - Respects prefers-reduced-motion.
 */
function HeroCart3D({ className = '' }) {
  const containerRef = useRef(null)
  const pointerRef = useRef({ x: 0, y: 0 })
  const prefersReducedMotion = usePrefersReducedMotion()

  const [canMount3D, setCanMount3D] = useState(false)
  const [canvasReady, setCanvasReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [inView, setInView] = useState(true)
  const [pageVisible, setPageVisible] = useState(true)

  // Decide after hydration/idle whether to download the lazy 3D chunk
  useEffect(() => {
    if (prefersReducedMotion || failed || !supportsInteractive3D()) {
      return undefined
    }

    // Defer chunk loading slightly so hero text & dashboard preview paint first
    const schedule =
      typeof window.requestIdleCallback === 'function'
        ? (cb) => window.requestIdleCallback(cb, { timeout: 1200 })
        : (cb) => window.setTimeout(cb, 220)

    const cancel =
      typeof window.cancelIdleCallback === 'function'
        ? (id) => window.cancelIdleCallback(id)
        : (id) => window.clearTimeout(id)

    const id = schedule(() => setCanMount3D(true))
    return () => cancel(id)
  }, [prefersReducedMotion, failed])

  // Pause rendering outside viewport
  useEffect(() => {
    const node = containerRef.current
    if (!node || typeof IntersectionObserver !== 'function') return undefined

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        setInView(Boolean(entry?.isIntersecting))
      },
      { rootMargin: '100px 0px', threshold: 0.01 }
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  // Pause rendering when browser tab is hidden
  useEffect(() => {
    if (typeof document === 'undefined') return undefined

    const handleVisibility = () => {
      setPageVisible(document.visibilityState !== 'hidden')
    }

    handleVisibility()
    document.addEventListener('visibilitychange', handleVisibility)
    return () => document.removeEventListener('visibilitychange', handleVisibility)
  }, [])

  // Subtle mouse-responsive rotation tracked in a ref (zero React re-renders per mouse move)
  useEffect(() => {
    if (!canMount3D || prefersReducedMotion) return undefined

    const handlePointerMove = (event) => {
      if (event.pointerType !== 'mouse') return
      const vw = window.innerWidth || 1
      const vh = window.innerHeight || 1
      const nx = Math.max(-1, Math.min(1, (event.clientX / vw - 0.5) * 2))
      const ny = Math.max(-1, Math.min(1, (event.clientY / vh - 0.5) * 2))
      pointerRef.current.x = nx
      pointerRef.current.y = ny
    }

    const handlePointerLeave = () => {
      pointerRef.current.x = 0
      pointerRef.current.y = 0
    }

    window.addEventListener('pointermove', handlePointerMove, { passive: true })
    document.addEventListener('mouseleave', handlePointerLeave)
    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
      document.removeEventListener('mouseleave', handlePointerLeave)
    }
  }, [canMount3D, prefersReducedMotion])

  const handleReady = useCallback(() => setCanvasReady(true), [])
  const handleFailure = useCallback(() => {
    setFailed(true)
    setCanvasReady(false)
  }, [])

  const isActive = inView && pageVisible && !prefersReducedMotion
  const showInteractive = canMount3D && !prefersReducedMotion && !failed

  return (
    <div
      ref={containerRef}
      className={`relative mx-auto aspect-square w-full max-w-[300px] select-none sm:max-w-[340px] lg:max-w-[390px] ${className}`}
    >
      {/* Subtle mint radial halo anchoring the floating cart on the #106EBE hero surface */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[10%] rounded-full bg-[radial-gradient(circle,rgba(15,252,190,0.22)_0%,rgba(255,255,255,0.08)_42%,transparent_72%)]"
      />

      {/* Optimized static WebP fallback (instant paint, mobile/reduced-motion/error fallback) */}
      <img
        src="/assets/hero-cart-3d.webp"
        alt="3D shopping cart filled with white, blue, and mint product boxes"
        width="768"
        height="768"
        loading="eager"
        decoding="async"
        className={`pointer-events-none absolute inset-0 h-full w-full object-contain transition-opacity duration-500 ease-out [mask-image:radial-gradient(ellipse_74%_74%_at_50%_50%,#000_56%,transparent_98%)] ${
          canvasReady && showInteractive ? 'opacity-0' : 'opacity-100'
        }`}
      />

      {/* Lazy-loaded interactive Three.js / React Three Fiber canvas */}
      {showInteractive && (
        <div
          className={`absolute inset-0 transition-opacity duration-500 ease-out ${
            canvasReady ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <CanvasErrorBoundary onError={handleFailure}>
            <Suspense fallback={null}>
              <HeroCartCanvas
                isActive={isActive}
                pointerRef={pointerRef}
                onReady={handleReady}
                onContextLost={handleFailure}
              />
            </Suspense>
          </CanvasErrorBoundary>
        </div>
      )}
    </div>
  )
}

export { HeroCart3D }
