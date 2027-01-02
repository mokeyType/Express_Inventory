import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { usePrefersReducedMotion } from '../motion/usePrefersReducedMotion'

const HeroCartCanvas = lazy(() => import('./HeroCartCanvas'))

const FALLBACK_ASSETS = [
  { src: '/assets/qr-scanner-3d.webp', alt: '3D QR scanner with mint scan beam' },
  { src: '/assets/analytics-3d.webp', alt: '3D analytics bar chart with trend arrow' },
  { src: '/assets/hero-cart-3d.webp', alt: '3D shopping cart with product boxes' },
  { src: '/assets/stocks-3d.webp', alt: '3D stacked inventory boxes on pallet' },
]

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

  const isWideViewport = window.innerWidth >= 768
  const isFinePointer =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches

  if (!isWideViewport || !isFinePointer) return false

  if (typeof navigator !== 'undefined') {
    if (typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 2) return false
    if (typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 2) {
      return false
    }
  }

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
 * ExpressInventory hero 4-asset 3D cluster (QR Scanner, Analytics, Shopping Cart, Stocks).
 * - On desktop/tablet capable devices: renders ALL 4 interactive models inside ONE shared
 *   lazy-loaded WebGL <Canvas> (zero mismatched image flash, single render loop).
 * - On mobile, low-spec, reduced-motion, or WebGL errors: never downloads the 3D chunk and
 *   shows a crisp 2×2 WebP fallback grid.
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
      className={`relative mx-auto aspect-[11/8] w-full max-w-[440px] select-none sm:max-w-[540px] lg:max-w-[700px] ${className}`}
    >
      {/* Subtle mint radial halo anchoring the 4-model constellation on the #106EBE hero surface */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[6%] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(15,252,190,0.2)_0%,rgba(255,255,255,0.08)_44%,transparent_72%)]"
      />

      {/* Optimized 2×2 WebP fallback grid ONLY for mobile, low-spec, reduced-motion, or WebGL errors */}
      {showStaticFallback && (
        <div className="grid h-full w-full grid-cols-2 items-center gap-3 p-2">
          {FALLBACK_ASSETS.map((item) => (
            <div
              key={item.src}
              className="flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-white/10 p-2 backdrop-blur-xs ring-1 ring-white/15"
            >
              <img
                src={item.src}
                alt={item.alt}
                width="320"
                height="320"
                loading="eager"
                decoding="async"
                className="h-full w-full object-contain [mask-image:radial-gradient(closest-side,#000_58%,transparent_96%)]"
              />
            </div>
          ))}
        </div>
      )}

      {/* Single shared lazy-loaded WebGL canvas rendering all 4 interactive 3D models */}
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
