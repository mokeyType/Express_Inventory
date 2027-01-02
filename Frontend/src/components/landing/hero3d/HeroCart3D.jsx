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
 * - On capable desktop/tablet devices: loads the lazy Three.js / R3F interactive scene immediately
 *   and fades it straight in over the soft mint halo — NO mismatched static image flash.
 * - On mobile, low-spec devices, reduced-motion, or WebGL errors: never downloads the 3D chunk
 *   and renders the optimized Blender-style WebP fallback with feathered edges.
 * - Completely pauses WebGL rendering when scrolled outside the viewport or tab is hidden.
 */
function HeroCart3D({ className = '' }) {
  const containerRef = useRef(null)
  const pointerRef = useRef({ x: 0, y: 0 })
  const prefersReducedMotion = usePrefersReducedMotion()

  const [canUseWebGL] = useState(() => supportsInteractive3D())
  const [canvasReady, setCanvasReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [inView, setInView] = useState(true)
  const [pageVisible, setPageVisible] = useState(true)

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

  const showInteractive = canUseWebGL && !prefersReducedMotion && !failed
  const showStaticFallback = !showInteractive
  const isActive = inView && pageVisible && showInteractive

  // Subtle mouse-responsive rotation tracked in a ref (zero React re-renders per mouse move)
  useEffect(() => {
    if (!showInteractive) return undefined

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
  }, [showInteractive])

  const handleReady = useCallback(() => setCanvasReady(true), [])
  const handleFailure = useCallback(() => {
    setFailed(true)
    setCanvasReady(false)
  }, [])

  return (
    <div
      ref={containerRef}
      className={`relative mx-auto aspect-[6/5] w-full max-w-[340px] select-none sm:max-w-[400px] lg:max-w-[460px] ${className}`}
    >
      {/* Subtle mint radial halo anchoring the floating cart on the #106EBE hero surface */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[8%] rounded-full bg-[radial-gradient(circle,rgba(15,252,190,0.22)_0%,rgba(255,255,255,0.08)_42%,transparent_72%)]"
      />

      {/* Optimized static WebP fallback ONLY for mobile, low-spec, reduced-motion, or WebGL errors */}
      {showStaticFallback && (
        <img
          src="/assets/hero-cart-3d.webp"
          alt="3D shopping cart filled with white, blue, and mint product boxes"
          width="768"
          height="768"
          loading="eager"
          decoding="async"
          className="pointer-events-none absolute inset-0 h-full w-full object-contain [mask-image:radial-gradient(closest-side,#000_52%,transparent_94%)]"
        />
      )}

      {/* Lazy-loaded interactive Three.js / React Three Fiber canvas (no mismatched image flash) */}
      {showInteractive && (
        <div
          className={`absolute inset-0 transition-opacity duration-300 ease-out ${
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
