import { useCallback, useEffect, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'
import { HeroCartModel } from './HeroCartModel'
import { QrScannerModel } from './QrScannerModel'
import { StocksModel } from './StocksModel'
import { AnalyticsModel } from './AnalyticsModel'

/**
 * Fires once from inside useFrame after WebGL actually renders its first live frame.
 */
function ReadySignal({ onReady }) {
  const firedRef = useRef(false)

  useFrame(() => {
    if (!firedRef.current) {
      firedRef.current = true
      onReady?.()
    }
  })

  return null
}

/**
 * Keeps a model mounted & GPU-warm inside the shared Canvas while smoothly scaling
 * it in/out. Sets visible=false once shrunk so inactive models cost zero draw calls.
 */
function ShowcaseSlot({ active, targetScale = 1, position = [0, 0, 0], children }) {
  const groupRef = useRef(null)
  const scaleRef = useRef(active ? targetScale : 0.001)

  useFrame((_state, delta) => {
    const group = groupRef.current
    if (!group) return

    const dt = Math.min(delta, 0.05)
    const goal = active ? targetScale : 0.001
    const speed = active ? 7.5 : 10.5
    const next = THREE.MathUtils.lerp(scaleRef.current, goal, 1 - Math.exp(-speed * dt))
    scaleRef.current = Math.abs(next - goal) < 0.002 ? goal : next

    const isVisible = scaleRef.current > 0.02
    group.visible = isVisible
    if (isVisible) {
      group.scale.setScalar(scaleRef.current)
    }
  })

  return (
    <group
      ref={groupRef}
      position={position}
      scale={active ? targetScale : 0.001}
      visible={active}
    >
      {children}
    </group>
  )
}

/**
 * Single shared WebGL <Canvas> displaying ONE large, hero-sized 3D model at a time:
 * 0: Sales & Cart | 1: QR & Payments | 2: Inventory & Stocks | 3: Business Analytics
 * - All 4 models stay GPU-warm for instant hitch-free transitions (inactive = visible:false).
 * - Uses resolution=64 procedural studio softboxes & capped dpr={[1, 1.5]} for fast load.
 */
function HeroCartCanvas({ activeIndex, isActive, pointerRef, onReady, onContextLost }) {
  const [canvasEl, setCanvasEl] = useState(null)

  const handleCreated = useCallback((state) => {
    state.camera.lookAt(0, -0.02, 0)
    setCanvasEl(state.gl.domElement)
  }, [])

  useEffect(() => {
    if (!canvasEl) return undefined

    const handleLost = (event) => {
      event.preventDefault()
      onContextLost?.()
    }

    canvasEl.addEventListener('webglcontextlost', handleLost, false)
    return () => {
      canvasEl.removeEventListener('webglcontextlost', handleLost, false)
    }
  }, [canvasEl, onContextLost])

  return (
    <Canvas
      dpr={[1, 1.5]}
      frameloop={isActive ? 'always' : 'never'}
      camera={{ position: [0.04, 1.38, 5.25], fov: 31, near: 0.1, far: 30 }}
      gl={{
        alpha: true,
        antialias: true,
        powerPreference: 'default',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.04,
      }}
      onCreated={handleCreated}
      className="h-full w-full"
      aria-label="Interactive 3D showcase cycling through Sales Cart, QR Payment Done, Stocks, and Analytics"
    >
      {/* Shared procedural studio environment (resolution 64 bakes 4x faster on frame 1) */}
      <Environment resolution={64} frames={1}>
        <Lightformer
          form="rect"
          intensity={2.2}
          color="#ffffff"
          position={[0, 5, 2]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[8, 6, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.7}
          color="#e4f2ff"
          position={[5, 2, 4]}
          rotation={[0, -Math.PI / 3, 0]}
          scale={[5, 4, 1]}
        />
        <Lightformer
          form="rect"
          intensity={2.5}
          color="#0ffcbe"
          position={[-5, 1.5, -2.5]}
          rotation={[0, Math.PI / 2.4, 0]}
          scale={[4, 4, 1]}
        />
        <Lightformer
          form="ring"
          intensity={1.0}
          color="#c9e6ff"
          position={[0, -4, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={8}
        />
      </Environment>

      {/* Studio 3-point lighting */}
      <hemisphereLight args={['#f0f7ff', '#0b4b8a', 1.1]} />
      <directionalLight position={[4.2, 6.2, 5.2]} intensity={1.9} color="#ffffff" />
      <directionalLight position={[-4.5, 2.8, 1.8]} intensity={0.78} color="#d6ecff" />
      <pointLight position={[-2.6, 1.6, -2.8]} intensity={2.4} distance={8} color="#0ffcbe" />

      <ShowcaseSlot active={activeIndex === 0} targetScale={0.94} position={[0.04, -0.02, 0]}>
        <HeroCartModel pointerRef={pointerRef} />
      </ShowcaseSlot>

      <ShowcaseSlot active={activeIndex === 1} targetScale={0.96} position={[0, -0.02, 0]}>
        <QrScannerModel pointerRef={pointerRef} />
      </ShowcaseSlot>

      <ShowcaseSlot active={activeIndex === 2} targetScale={0.96} position={[0, -0.06, 0]}>
        <StocksModel pointerRef={pointerRef} />
      </ShowcaseSlot>

      <ShowcaseSlot active={activeIndex === 3} targetScale={0.94} position={[0, -0.02, 0]}>
        <AnalyticsModel pointerRef={pointerRef} />
      </ShowcaseSlot>

      <ReadySignal onReady={onReady} />
    </Canvas>
  )
}

export default HeroCartCanvas
