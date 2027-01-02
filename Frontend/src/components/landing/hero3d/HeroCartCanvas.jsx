import { useCallback, useEffect, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'
import { HeroCartModel } from './HeroCartModel'

/**
 * Fires once after the WebGL scene renders its initial frame so the static WebP
 * fallback can cross-fade out cleanly with zero blank flash.
 */
function ReadySignal({ onReady }) {
  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      onReady?.()
    })
    return () => window.cancelAnimationFrame(id)
  }, [onReady])

  return null
}

/**
 * Lazy-loaded React Three Fiber scene for the Hero shopping cart.
 * - Uses procedural Lightformer studio softboxes (zero external HDRI fetches).
 * - Pauses rendering completely (frameloop="never") whenever outside viewport or tab hidden.
 * - Transparent alpha background blends seamlessly over the #106EBE hero grid surface.
 */
function HeroCartCanvas({ isActive, pointerRef, onReady, onContextLost }) {
  const [canvasEl, setCanvasEl] = useState(null)

  const handleCreated = useCallback((state) => {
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
      camera={{ position: [0.15, 1.32, 4.35], fov: 31, near: 0.1, far: 30 }}
      gl={{
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.06,
      }}
      onCreated={handleCreated}
      className="h-full w-full"
      aria-label="Interactive 3D shopping cart with stacked inventory boxes"
    >
      {/* Procedural studio environment for crisp chrome & bevel reflections */}
      <Environment resolution={128} frames={1}>
        <Lightformer
          form="rect"
          intensity={2.6}
          color="#ffffff"
          position={[0, 5, 2]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[8, 6, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.8}
          color="#e4f2ff"
          position={[5, 2, 4]}
          rotation={[0, -Math.PI / 3, 0]}
          scale={[5, 4, 1]}
        />
        <Lightformer
          form="rect"
          intensity={2.4}
          color="#0ffcbe"
          position={[-5, 1.5, -2.5]}
          rotation={[0, Math.PI / 2.4, 0]}
          scale={[4, 4, 1]}
        />
        <Lightformer
          form="ring"
          intensity={1.1}
          color="#c9e6ff"
          position={[0, -4, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={8}
        />
      </Environment>

      {/* Studio 3-point lighting */}
      <hemisphereLight args={['#f4faff', '#0c4f8f', 1.15]} />
      <directionalLight position={[4.2, 6.2, 5.2]} intensity={2.15} color="#ffffff" />
      <directionalLight position={[-4.5, 2.8, 1.8]} intensity={0.75} color="#d6ecff" />
      <pointLight position={[-2.6, 1.6, -2.8]} intensity={2.2} distance={8} color="#0ffcbe" />

      <HeroCartModel pointerRef={pointerRef} />
      <ReadySignal onReady={onReady} />
    </Canvas>
  )
}

export default HeroCartCanvas
