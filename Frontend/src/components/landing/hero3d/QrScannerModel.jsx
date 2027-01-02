import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { CART_COLORS, createSoftShadowTexture } from './cartGeometry'

const BASE_YAW = 0.28
const BASE_PITCH = 0.08
const MAX_MOUSE_YAW = 0.22
const MAX_MOUSE_PITCH = 0.1

/**
 * Generates a crisp 256×256 procedural QR code card texture with rounded navy modules
 * and bright mint corner framing accents. Zero external network image requests.
 */
function createQrCardTexture() {
  if (typeof document === 'undefined') return null

  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  // Clean pure-white card surface
  ctx.fillStyle = '#f8fbff'
  ctx.fillRect(0, 0, size, size)

  // Subtle mint accent corner brackets
  ctx.strokeStyle = '#0ffcbe'
  ctx.lineWidth = 8
  ctx.lineCap = 'round'
  const m = 22
  const b = 34
  const corners = [
    [[m, m + b], [m, m], [m + b, m]],
    [[size - m - b, m], [size - m, m], [size - m, m + b]],
    [[m, size - m - b], [m, size - m], [m + b, size - m]],
    [[size - m - b, size - m], [size - m, size - m], [size - m, size - m - b]],
  ]
  for (const pts of corners) {
    ctx.beginPath()
    ctx.moveTo(pts[0][0], pts[0][1])
    ctx.lineTo(pts[1][0], pts[1][1])
    ctx.lineTo(pts[2][0], pts[2][1])
    ctx.stroke()
  }

  // Geometric rounded QR grid (deterministic pattern)
  const cells = 9
  const pad = 48
  const step = (size - pad * 2) / cells
  const pattern = [
    '111010111',
    '101001101',
    '111010111',
    '000101000',
    '101110101',
    '010011010',
    '111010011',
    '101001100',
    '111010111',
  ]

  for (let r = 0; r < cells; r += 1) {
    for (let c = 0; c < cells; c += 1) {
      if (pattern[r][c] === '1') {
        const isFinderCenter =
          (r === 1 && c === 1) || (r === 1 && c === 7) || (r === 7 && c === 1)
        ctx.fillStyle = isFinderCenter ? '#106ebe' : '#0b1e36'
        ctx.beginPath()
        ctx.roundRect(pad + c * step + 1.5, pad + r * step + 1.5, step - 3, step - 3, 3.5)
        ctx.fill()
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

/**
 * Generates a soft mint translucent scan beam gradient texture.
 */
function createBeamTexture() {
  if (typeof document === 'undefined') return null
  const w = 128
  const h = 128
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  const grad = ctx.createLinearGradient(0, 0, w, 0)
  grad.addColorStop(0, 'rgba(15, 252, 190, 0.58)')
  grad.addColorStop(0.55, 'rgba(15, 252, 190, 0.22)')
  grad.addColorStop(1, 'rgba(15, 252, 190, 0.04)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, h)

  const tex = new THREE.CanvasTexture(canvas)
  tex.needsUpdate = true
  return tex
}

/**
 * Procedural 3D QR Scanner asset matching the ExpressInventory cart palette:
 * white satin body, royal blue (#106EBE) accents, brushed chrome bezel,
 * glowing mint (#0FFCBE) scan beam & floating rounded QR card.
 */
function QrScannerModel({ pointerRef }) {
  const rootRef = useRef(null)
  const scanLineRef = useRef(null)
  const shadowRef = useRef(null)
  const elapsedRef = useRef(0)

  const resources = useMemo(() => {
    const whiteBody = new THREE.MeshStandardMaterial({
      color: '#f2f7fd',
      roughness: 0.28,
      metalness: 0.06,
    })
    const blueAccent = new THREE.MeshStandardMaterial({
      color: CART_COLORS.blueBox,
      roughness: 0.3,
      metalness: 0.14,
    })
    const chrome = new THREE.MeshStandardMaterial({
      color: CART_COLORS.chrome,
      roughness: 0.2,
      metalness: 0.88,
    })
    const lensDark = new THREE.MeshStandardMaterial({
      color: '#0e1f36',
      roughness: 0.12,
      metalness: 0.45,
    })
    const mintGlow = new THREE.MeshStandardMaterial({
      color: CART_COLORS.mint,
      emissive: CART_COLORS.mint,
      emissiveIntensity: 0.55,
      roughness: 0.22,
      metalness: 0.1,
    })
    const qrTex = createQrCardTexture()
    const qrFaceMat = new THREE.MeshStandardMaterial({
      map: qrTex,
      roughness: 0.36,
      metalness: 0.04,
    })
    const beamTex = createBeamTexture()
    const beamMat = new THREE.MeshBasicMaterial({
      map: beamTex,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    })
    const shadowTex = createSoftShadowTexture()

    // Scanner geometries
    const headGeo = new RoundedBoxGeometry(0.96, 0.48, 0.56, 4, 0.14)
    const capGeo = new RoundedBoxGeometry(0.84, 0.14, 0.46, 3, 0.06)
    const bezelGeo = new RoundedBoxGeometry(0.1, 0.38, 0.48, 3, 0.04)
    const lensGeo = new RoundedBoxGeometry(0.06, 0.28, 0.38, 2, 0.02)
    const handleGeo = new RoundedBoxGeometry(0.32, 0.96, 0.36, 4, 0.12)
    const gripGeo = new RoundedBoxGeometry(0.1, 0.68, 0.24, 3, 0.04)
    const triggerGeo = new RoundedBoxGeometry(0.12, 0.22, 0.18, 3, 0.05)
    const footGeo = new RoundedBoxGeometry(0.42, 0.14, 0.44, 3, 0.06)

    // QR card geometry
    const cardGeo = new RoundedBoxGeometry(0.08, 1.06, 1.06, 3, 0.08)

    // Subtle trapezoid scan beam plane connecting lens to card
    const beamGeo = new THREE.PlaneGeometry(0.88, 0.62)

    return {
      materials: { whiteBody, blueAccent, chrome, lensDark, mintGlow, qrFaceMat, beamMat },
      textures: [qrTex, beamTex, shadowTex].filter(Boolean),
      geometries: [headGeo, capGeo, bezelGeo, lensGeo, handleGeo, gripGeo, triggerGeo, footGeo, cardGeo, beamGeo],
      headGeo,
      capGeo,
      bezelGeo,
      lensGeo,
      handleGeo,
      gripGeo,
      triggerGeo,
      footGeo,
      cardGeo,
      beamGeo,
      shadowTex,
    }
  }, [])

  useEffect(() => {
    return () => {
      resources.geometries.forEach((g) => g.dispose())
      Object.values(resources.materials).forEach((m) => m.dispose())
      resources.textures.forEach((t) => t.dispose())
    }
  }, [resources])

  useFrame((_state, delta) => {
    const root = rootRef.current
    if (!root) return

    const dt = Math.min(delta, 0.05)
    elapsedRef.current += dt
    const t = elapsedRef.current

    const floatY = Math.sin(t * 1.5 + 0.6) * 0.055
    const idleSway = Math.sin(t * 0.78) * 0.04

    const px = pointerRef.current?.x ?? 0
    const py = pointerRef.current?.y ?? 0

    const lerpSpeed = 1 - Math.exp(-5.5 * dt)
    root.position.y = THREE.MathUtils.lerp(root.position.y, floatY + 0.04, lerpSpeed)
    root.rotation.y = THREE.MathUtils.lerp(root.rotation.y, BASE_YAW + px * MAX_MOUSE_YAW + idleSway, lerpSpeed)
    root.rotation.x = THREE.MathUtils.lerp(root.rotation.x, BASE_PITCH + py * MAX_MOUSE_PITCH, lerpSpeed)

    if (scanLineRef.current) {
      scanLineRef.current.position.y = Math.sin(t * 2.4) * 0.3
    }

    if (shadowRef.current) {
      const n = (floatY + 0.055) / 0.11
      const s = 1 - n * 0.07
      shadowRef.current.scale.set(s, s, 1)
      shadowRef.current.material.opacity = 0.7 - n * 0.18
    }
  })

  return (
    <group position={[0.04, -0.06, 0]} scale={0.94}>
      <group ref={rootRef} rotation={[BASE_PITCH, BASE_YAW, 0]}>
        {/* Handheld QR scanner tilted slightly toward the floating QR card */}
        <group position={[-0.64, -0.02, 0.1]} rotation={[0, -0.1, -0.1]}>
          {/* Main white rounded scanner head */}
          <mesh position={[0.04, 0.42, 0]} geometry={resources.headGeo} material={resources.materials.whiteBody} />
          {/* Royal blue upper cap crown */}
          <mesh position={[0.0, 0.64, 0]} geometry={resources.capGeo} material={resources.materials.blueAccent} />
          {/* Brushed chrome optical rim bezel */}
          <mesh position={[0.5, 0.42, 0]} geometry={resources.bezelGeo} material={resources.materials.chrome} />
          {/* Dark optical aperture */}
          <mesh position={[0.53, 0.42, 0]} geometry={resources.lensGeo} material={resources.materials.lensDark} />
          {/* Glowing mint emitter strip */}
          <mesh position={[0.56, 0.42, 0]} material={resources.materials.mintGlow}>
            <boxGeometry args={[0.025, 0.055, 0.28]} />
          </mesh>

          {/* Ergonomic handle */}
          <group position={[-0.18, -0.16, 0]} rotation={[0, 0, -0.28]}>
            <mesh geometry={resources.handleGeo} material={resources.materials.whiteBody} />
            <mesh position={[-0.13, -0.02, 0]} geometry={resources.gripGeo} material={resources.materials.blueAccent} />
            <mesh position={[0.16, 0.2, 0]} geometry={resources.triggerGeo} material={resources.materials.mintGlow} />
            <mesh position={[0, -0.46, 0]} geometry={resources.footGeo} material={resources.materials.blueAccent} />
          </group>
        </group>

        {/* Translucent glowing mint scan beam */}
        <mesh position={[0.26, 0.26, 0.02]} rotation={[0, -0.08, -0.12]} geometry={resources.beamGeo} material={resources.materials.beamMat} />

        {/* Floating rounded white QR code card */}
        <group position={[0.74, 0.16, -0.06]} rotation={[0, -0.26, 0.04]}>
          <mesh geometry={resources.cardGeo} material={resources.materials.whiteBody} />
          {/* Printed QR code face facing scanner/camera */}
          <mesh position={[-0.045, 0, 0]} rotation={[0, -Math.PI / 2, 0]} material={resources.materials.qrFaceMat}>
            <planeGeometry args={[0.92, 0.92]} />
          </mesh>
          <mesh position={[0.045, 0, 0]} rotation={[0, Math.PI / 2, 0]} material={resources.materials.qrFaceMat}>
            <planeGeometry args={[0.92, 0.92]} />
          </mesh>
          {/* Animated mint laser scan bar sweeping across the QR card */}
          <mesh ref={scanLineRef} position={[-0.052, 0, 0]} material={resources.materials.mintGlow}>
            <boxGeometry args={[0.016, 0.028, 0.86]} />
          </mesh>
        </group>
      </group>

      {resources.shadowTex && (
        <mesh ref={shadowRef} position={[0, -0.92, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.8, 1.8]} />
          <meshBasicMaterial map={resources.shadowTex} transparent opacity={0.65} depthWrite={false} />
        </mesh>
      )}
    </group>
  )
}

export { QrScannerModel }
