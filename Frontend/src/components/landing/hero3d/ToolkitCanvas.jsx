import { useCallback, useEffect, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'
import { QrScannerModel } from './QrScannerModel'
import { StocksModel } from './StocksModel'
import { AnalyticsModel } from './AnalyticsModel'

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
 * Shared lazy-loaded React Three Fiber canvas for the secondary landing-page 3D assets
 * (QR Scanner, Stocks, Analytics). Reuses the same chunk and procedural Lightformer studio
 * lighting as the hero cart while keeping DPR capped for smooth multi-card performance.
 */
function ToolkitCanvas({ variant, isActive, pointerRef, onReady, onContextLost }) {
  const [canvasEl, setCanvasEl] = useState(null)

  const handleCreated = useCallback((state) => {
    state.camera.lookAt(0, 0, 0)
    setCanvasEl(state.gl.domElement)
  }, [])

  useEffect(() => {
    if (!canvasEl) return undefined
    const handleLost = (event) => {
      event.preventDefault()
      onContextLost?.()
    }
    canvasEl.addEventListener('webglcontextlost', handleLost, false)
    return () => canvasEl.removeEventListener('webglcontextlost', handleLost, false)
  }, [canvasEl, onContextLost])

  const cameraConfig =
    variant === 'qr-scanner'
      ? { position: [0.1, 0.8, 4.95], fov: 30, near: 0.1, far: 25 }
      : variant === 'stocks'
        ? { position: [0.0, 1.35, 5.2], fov: 30, near: 0.1, far: 25 }
        : { position: [0.0, 1.05, 5.0], fov: 30, near: 0.1, far: 25 }

  return (
    <Canvas
      dpr={[1, 1.5]}
      frameloop={isActive ? 'always' : 'never'}
      camera={cameraConfig}
      gl={{
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.04,
      }}
      onCreated={handleCreated}
      className="h-full w-full"
    >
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
          color="#dceeff"
          position={[5, 2, 4]}
          rotation={[0, -Math.PI / 3, 0]}
          scale={[5, 4, 1]}
        />
        <Lightformer
          form="rect"
          intensity={2.3}
          color="#0ffcbe"
          position={[-5, 1.5, -2.5]}
          rotation={[0, Math.PI / 2.4, 0]}
          scale={[4, 4, 1]}
        />
      </Environment>

      <hemisphereLight args={['#f4faff', '#10549a', 1.05]} />
      <directionalLight position={[4.0, 6.0, 5.0]} intensity={1.9} color="#ffffff" />
      <directionalLight position={[-4.0, 2.5, 2.0]} intensity={0.7} color="#d6ecff" />
      <pointLight position={[-2.4, 1.6, -2.5]} intensity={2.2} distance={8} color="#0ffcbe" />

      {variant === 'qr-scanner' && <QrScannerModel pointerRef={pointerRef} />}
      {variant === 'stocks' && <StocksModel pointerRef={pointerRef} />}
      {variant === 'analytics' && <AnalyticsModel pointerRef={pointerRef} />}
      <ReadySignal onReady={onReady} />
    </Canvas>
  )
}

export default ToolkitCanvas
