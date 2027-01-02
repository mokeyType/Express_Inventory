import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { usePrefersReducedMotion } from '../motion/usePrefersReducedMotion'

const ToolkitCanvas = lazy(() => import('./ToolkitCanvas'))

class ToolkitErrorBoundary extends Component {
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
 * Lazy, viewport-mounted 3D asset card wrapper for QR Scanner, Stocks, and Analytics.
 * - Mounts WebGL only when scrolled near the viewport (conserves browser WebGL contexts).
 * - Pauses rendering completely outside viewport or when tab is hidden.
 * - Displays optimized static WebP fallbacks on mobile, low-spec, reduced-motion, or error.
 */
function AssetCard3D({ variant, fallbackSrc, alt }) {
  const containerRef = useRef(null)
  const pointerRef = useRef({ x: 0, y: 0 })
  const prefersReducedMotion = usePrefersReducedMotion()

  const [canUseWebGL] = useState(() => supportsInteractive3D())
  const [hasEntered, setHasEntered] = useState(false)
  const [inView, setInView] = useState(false)
  const [pageVisible, setPageVisible] = useState(true)
  const [canvasReady, setCanvasReady] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const node = containerRef.current
    if (!node || typeof IntersectionObserver !== 'function') return undefined

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        const visible = Boolean(entry?.isIntersecting)
        setInView(visible)
        if (visible) setHasEntered(true)
      },
      { rootMargin: '180px 0px', threshold: 0.01 }
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (typeof document === 'undefined') return undefined
    const handleVisibility = () => setPageVisible(document.visibilityState !== 'hidden')
    handleVisibility()
    document.addEventListener('visibilitychange', handleVisibility)
    return () => document.removeEventListener('visibilitychange', handleVisibility)
  }, [])

  const showInteractive = canUseWebGL && !prefersReducedMotion && !failed
  const showStaticFallback = !showInteractive
  const isActive = inView && pageVisible && showInteractive

  const handlePointerMove = useCallback((event) => {
    if (event.pointerType !== 'mouse') return
    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect || rect.width === 0 || rect.height === 0) return
    pointerRef.current.x = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width - 0.5) * 2))
    pointerRef.current.y = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height - 0.5) * 2))
  }, [])

  const handlePointerLeave = useCallback(() => {
    pointerRef.current.x = 0
    pointerRef.current.y = 0
  }, [])

  const handleReady = useCallback(() => setCanvasReady(true), [])
  const handleFailure = useCallback(() => {
    setFailed(true)
    setCanvasReady(false)
  }, [])

  return (
    <div
      ref={containerRef}
      onPointerMove={showInteractive ? handlePointerMove : undefined}
      onPointerLeave={showInteractive ? handlePointerLeave : undefined}
      className="relative aspect-[6/5] w-full overflow-hidden rounded-lg bg-[#eaf4fc]/60 dark:bg-[#0d1a2c]/70"
      aria-label={alt}
    >
      {/* Subtle brand blue/mint studio glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[8%] rounded-full bg-[radial-gradient(circle,rgba(15,252,190,0.16)_0%,rgba(16,110,190,0.12)_48%,transparent_76%)]"
      />

      {showStaticFallback && (
        <img
          src={fallbackSrc}
          alt={alt}
          width="640"
          height="640"
          loading="lazy"
          decoding="async"
          className="pointer-events-none absolute inset-0 h-full w-full object-contain p-3 [mask-image:radial-gradient(closest-side,#000_64%,transparent_98%)] dark:mix-blend-normal"
        />
      )}

      {showInteractive && hasEntered && (
        <div
          className={`absolute inset-0 transition-opacity duration-300 ease-out ${
            canvasReady ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <ToolkitErrorBoundary onError={handleFailure}>
            <Suspense fallback={null}>
              <ToolkitCanvas
                variant={variant}
                isActive={isActive}
                pointerRef={pointerRef}
                onReady={handleReady}
                onContextLost={handleFailure}
              />
            </Suspense>
          </ToolkitErrorBoundary>
        </div>
      )}
    </div>
  )
}

export { AssetCard3D }
