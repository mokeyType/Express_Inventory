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
 * Prevents revealing an empty canvas when landing on a scrolled hash URL while paused.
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
 * Single shared WebGL <Canvas> rendering all 4 ExpressInventory 3D hero assets
 * (QR Scanner, Analytics, Shopping Cart, Stocks) in a balanced 2×2 constellation.
 * - Uses ONE WebGL context & ONE render loop for peak GPU/CPU efficiency.
 * - Uses procedural Lightformer studio softboxes (zero external HDRI fetches).
 * - Pauses rendering completely (frameloop="never") whenever outside viewport or tab hidden.
 */
function HeroCartCanvas({ isActive, pointerRef, onReady, onContextLost }) {
  const [canvasEl, setCanvasEl] = useState(null)

  const handleCreated = useCallback((state) => {
    state.camera.lookAt(0, 0.02, 0)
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
      dpr={[1, 2]}
      frameloop={isActive ? 'always' : 'never'}
      camera={{ position: [0.0, 0.34, 7.1], fov: 33, near: 0.1, far: 40 }}
      gl={{
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.04,
      }}
      onCreated={handleCreated}
      className="h-full w-full"
      aria-label="Interactive 3D showcase of ExpressInventory tools: QR Payment Done, Analytics, Shopping Cart, and Stocks"
    >
      {/* Shared procedural studio environment for crisp chrome & bevel reflections */}
      <Environment resolution={128} frames={1}>
        <Lightformer
          form="rect"
          intensity={2.2}
          color="#ffffff"
          position={[0, 6, 3]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[12, 8, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.7}
          color="#e4f2ff"
          position={[7, 2, 5]}
          rotation={[0, -Math.PI / 3, 0]}
          scale={[7, 5, 1]}
        />
        <Lightformer
          form="rect"
          intensity={2.5}
          color="#0ffcbe"
          position={[-7, 2, -3]}
          rotation={[0, Math.PI / 2.4, 0]}
          scale={[6, 5, 1]}
        />
        <Lightformer
          form="ring"
          intensity={1.0}
          color="#c9e6ff"
          position={[0, -5, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={12}
        />
      </Environment>

      {/* Studio 3-point lighting */}
      <hemisphereLight args={['#f0f7ff', '#0b4b8a', 1.1]} />
      <directionalLight position={[5.2, 7.2, 6.2]} intensity={1.9} color="#ffffff" />
      <directionalLight position={[-5.5, 3.4, 2.2]} intensity={0.78} color="#d6ecff" />
      <pointLight position={[-3.2, 2.0, -3.0]} intensity={2.6} distance={12} color="#0ffcbe" />

      {/* Top-left: QR Code + Payment Done Status */}
      <group position={[-1.6, 0.96, 0.08]} scale={0.76}>
        <QrScannerModel pointerRef={pointerRef} />
      </group>

      {/* Top-right: Analytics */}
      <group position={[1.62, 0.98, -0.04]} scale={0.78}>
        <AnalyticsModel pointerRef={pointerRef} />
      </group>

      {/* Bottom-left: Shopping Cart */}
      <group position={[-1.56, -0.88, 0.16]} scale={0.82}>
        <HeroCartModel pointerRef={pointerRef} />
      </group>

      {/* Bottom-right: Stocks */}
      <group position={[1.62, -0.86, 0.08]} scale={0.78}>
        <StocksModel pointerRef={pointerRef} />
      </group>

      <ReadySignal onReady={onReady} />
    </Canvas>
  )
}

export default HeroCartCanvas
