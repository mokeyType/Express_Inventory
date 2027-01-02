import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { usePrefersReducedMotion } from '../motion/usePrefersReducedMotion'

const HeroCartCanvas = lazy(() => import('./HeroCartCanvas'))

const AUTO_ROTATE_MS = 5000

const HERO_MODELS = [
  { id: 'cart', label: 'Sales & Cart' },
  { id: 'qr-paid', label: 'QR & Payments' },
  { id: 'stocks', label: 'Inventory & Stocks' },
  { id: 'analytics', label: 'Business Analytics' },
]

class CanvasErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error) {
    if (import.meta.env.DEV) {
      console.error('Hero 3D scene failed to render:', error)
    }
    this.props.onError?.()
  }

  render() {
    if (this.state.hasError) return null
    return this.props.children
  }
}

/**
 * Lightweight capability check without creating/losing a throwaway WebGL context.
 */
function supportsInteractive3D() {
  if (typeof window === 'undefined') return false

  const isWideViewport = window.innerWidth >= 768
  const isFinePointer =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches

  if (!isWideViewport || !isFinePointer) return false

  if (typeof navigator !== 'undefined') {
    if (typeof navigator.deviceMemory === 'number' && navigator.deviceMemory < 2) return false
  }

  return typeof window.WebGLRenderingContext === 'function'
}

/**
 * ExpressInventory hero 3D showcase displaying ONE large interactive model at a time,
 * smoothly cycling every 5 seconds (pausing on hover, offscreen, or hidden tab).
 * - Zero overlapping fallback cards while compiling; seamless cart WebP only for mobile/reduced-motion/error.
 */
function HeroCart3D({ className = '' }) {
  const containerRef = useRef(null)
  const pointerRef = useRef({ x: 0, y: 0 })
  const prefersReducedMotion = usePrefersReducedMotion()

  const [canUseWebGL] = useState(() => supportsInteractive3D())
  const [activeIndex, setActiveIndex] = useState(0)
  const [hovered, setHovered] = useState(false)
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
  const isActive = inView && pageVisible && showInteractive

  // Auto-advance one model every 5s once the live 3D scene is ready
  useEffect(() => {
    if (!showInteractive || !canvasReady || !isActive || hovered) return undefined

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % HERO_MODELS.length)
    }, AUTO_ROTATE_MS)

    return () => window.clearInterval(timer)
  }, [showInteractive, canvasReady, isActive, hovered, activeIndex])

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

  const currentModel = HERO_MODELS[activeIndex]

  return (
    <div
      ref={containerRef}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={`relative mx-auto flex w-full max-w-[360px] flex-col items-center select-none sm:max-w-[440px] lg:max-w-[520px] ${className}`}
    >
      {/* Large focused single-model stage */}
      <div className="relative aspect-[6/5] w-full">
        {/* Clean subtle mint ambient halo (zero boxes or flashing images while compiling) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[8%] rounded-full bg-[radial-gradient(circle,rgba(15,252,190,0.22)_0%,rgba(255,255,255,0.07)_44%,transparent_72%)]"
        />

        {/* Seamless blue-background cart fallback ONLY for mobile, reduced-motion, or WebGL error */}
        {!showInteractive && (
          <img
            src="/assets/hero-cart-3d.webp"
            alt="3D shopping cart filled with white, blue, and mint product boxes"
            width="768"
            height="768"
            loading="eager"
            decoding="async"
            className="pointer-events-none mx-auto h-full w-auto max-w-full object-contain [mask-image:radial-gradient(closest-side,#000_48%,transparent_92%)]"
          />
        )}

        {/* Single shared lazy-loaded WebGL canvas rendering one model at a time */}
        {showInteractive && (
          <div
            className={`absolute inset-0 transition-opacity duration-300 ease-out ${
              canvasReady ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <CanvasErrorBoundary onError={handleFailure}>
              <Suspense fallback={null}>
                <HeroCartCanvas
                  activeIndex={activeIndex}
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

      {/* Minimal label + interactive dot controls matching the landing page's mint accent */}
      {showInteractive && canvasReady && (
        <div className="mt-2 flex flex-col items-center gap-2.5">
          <span
            key={currentModel.id}
            className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[12px] font-medium tracking-[0.01em] text-white/95 backdrop-blur-xs"
          >
            {currentModel.label}
          </span>
          <div
            className="flex items-center gap-2"
            role="tablist"
            aria-label="Choose 3D hero visual"
          >
            {HERO_MODELS.map((model, idx) => {
              const selected = idx === activeIndex
              return (
                <button
                  key={model.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-label={`Show ${model.label}`}
                  onClick={() => setActiveIndex(idx)}
                  className={`h-2 rounded-full transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0ffcbe]/70 ${
                    selected ? 'w-6 bg-[#0ffcbe]' : 'w-2 bg-white/35 hover:bg-white/60'
                  }`}
                />
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

export { HeroCart3D }
