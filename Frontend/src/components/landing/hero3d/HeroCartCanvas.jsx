import { useCallback, useEffect, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'
import { HeroCartModel } from './HeroCartModel'

/**
 * Fires once from inside useFrame after WebGL actually renders its first live frame.
 * Prevents the static WebP fallback from fading out into an empty canvas when the user
 * lands on a scrolled hash URL (e.g. /#features) while frameloop is paused.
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
 * Lazy-loaded React Three Fiber scene for the Hero shopping cart.
 * - Uses procedural Lightformer studio softboxes (zero external HDRI fetches).
 * - Pauses rendering completely (frameloop="never") whenever outside viewport or tab hidden.
 * - Transparent alpha background blends seamlessly over the #106EBE hero grid surface.
 */
function HeroCartCanvas({ isActive, pointerRef, onReady, onContextLost }) {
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
      dpr={[1, 2]}
      frameloop={isActive ? 'always' : 'never'}
      camera={{ position: [0.04, 1.48, 5.45], fov: 30, near: 0.1, far: 30 }}
      gl={{
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.02,
      }}
      onCreated={handleCreated}
      className="h-full w-full"
      aria-label="Interactive 3D shopping cart with stacked inventory boxes"
    >
      {/* Procedural studio environment for crisp chrome & bevel reflections */}
      <Environment resolution={128} frames={1}>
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
      <hemisphereLight args={['#f0f7ff', '#0b4b8a', 1.05]} />
      <directionalLight position={[4.2, 6.2, 5.2]} intensity={1.85} color="#ffffff" />
      <directionalLight position={[-4.5, 2.8, 1.8]} intensity={0.75} color="#d6ecff" />
      <pointLight position={[-2.6, 1.6, -2.8]} intensity={2.4} distance={8} color="#0ffcbe" />

      <HeroCartModel pointerRef={pointerRef} />
      <ReadySignal onReady={onReady} />
    </Canvas>
  )
}

export default HeroCartCanvas
