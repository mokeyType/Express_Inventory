import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { CART_COLORS, createSoftShadowTexture } from './cartGeometry'

const BASE_YAW = -0.32
const BASE_PITCH = 0.12
const MAX_MOUSE_YAW = 0.24
const MAX_MOUSE_PITCH = 0.1

/**
 * Generates a subtle 256×256 grid canvas texture for the chart pedestal top surface.
 */
function createPedestalGridTexture() {
  if (typeof document === 'undefined') return null
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.fillStyle = '#f3f8fe'
  ctx.fillRect(0, 0, size, size)

  ctx.strokeStyle = 'rgba(16, 110, 190, 0.14)'
  ctx.lineWidth = 2
  const step = size / 8
  for (let i = 1; i < 8; i += 1) {
    ctx.beginPath()
    ctx.moveTo(i * step, 0)
    ctx.lineTo(i * step, size)
    ctx.stroke()

    ctx.beginPath()
    ctx.moveTo(0, i * step)
    ctx.lineTo(size, i * step)
    ctx.stroke()
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

/**
 * Procedural 3D Analytics asset matching the ExpressInventory cart palette:
 * sleek rounded white pedestal base with 4 ascending glossy-satin bars
 * (ice blue -> royal blue -> deep blue -> mint #0FFCBE) and a floating curved trend arrow.
 */
function AnalyticsModel({ pointerRef }) {
  const rootRef = useRef(null)
  const arrowGroupRef = useRef(null)
  const shadowRef = useRef(null)
  const elapsedRef = useRef(0)

  const resources = useMemo(() => {
    const gridTex = createPedestalGridTexture()
    const shadowTex = createSoftShadowTexture()

    const pedestalMat = new THREE.MeshStandardMaterial({
      color: '#f2f7fd',
      roughness: 0.3,
      metalness: 0.08,
    })
    const gridTopMat = new THREE.MeshStandardMaterial({
      map: gridTex,
      roughness: 0.4,
      metalness: 0.04,
    })
    const chrome = new THREE.MeshStandardMaterial({
      color: CART_COLORS.chrome,
      roughness: 0.18,
      metalness: 0.9,
    })
    const barIce = new THREE.MeshStandardMaterial({
      color: '#bcdaf9',
      roughness: 0.28,
      metalness: 0.1,
    })
    const barBlue = new THREE.MeshStandardMaterial({
      color: '#0b549a',
      roughness: 0.26,
      metalness: 0.16,
    })
    const barDeep = new THREE.MeshStandardMaterial({
      color: '#073c70',
      roughness: 0.26,
      metalness: 0.18,
    })
    const barMint = new THREE.MeshStandardMaterial({
      color: CART_COLORS.mint,
      emissive: CART_COLORS.mint,
      emissiveIntensity: 0.2,
      roughness: 0.22,
      metalness: 0.12,
    })

    const baseGeo = new RoundedBoxGeometry(2.2, 0.22, 1.32, 4, 0.07)
    const trimGeo = new RoundedBoxGeometry(2.04, 0.04, 0.06, 2, 0.015)

    const bars = [
      { geo: new RoundedBoxGeometry(0.36, 0.48, 0.36, 3, 0.055), mat: barIce, x: -0.72, h: 0.48 },
      { geo: new RoundedBoxGeometry(0.36, 0.78, 0.36, 3, 0.055), mat: barBlue, x: -0.24, h: 0.78 },
      { geo: new RoundedBoxGeometry(0.36, 1.08, 0.36, 3, 0.055), mat: barDeep, x: 0.24, h: 1.08 },
      { geo: new RoundedBoxGeometry(0.36, 1.44, 0.36, 3, 0.055), mat: barMint, x: 0.72, h: 1.44 },
    ]

    // Floating curved ascending trend ribbon
    const trendCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.78, 0.14, 0.32),
      new THREE.Vector3(-0.26, 0.46, 0.32),
      new THREE.Vector3(0.24, 0.78, 0.32),
      new THREE.Vector3(0.76, 1.18, 0.32),
    ])
    const trendGeo = new THREE.TubeGeometry(trendCurve, 28, 0.042, 10, false)
    const headGeo = new THREE.ConeGeometry(0.115, 0.24, 16)
    const nodeGeo = new THREE.SphereGeometry(0.068, 16, 14)

    return {
      materials: { pedestalMat, gridTopMat, chrome, barIce, barBlue, barDeep, barMint },
      textures: [gridTex, shadowTex].filter(Boolean),
      geometries: [baseGeo, trimGeo, trendGeo, headGeo, nodeGeo, ...bars.map((b) => b.geo)],
      baseGeo,
      trimGeo,
      trendGeo,
      headGeo,
      nodeGeo,
      bars,
      shadowTex,
      nodes: [
        [-0.72, 0.16, 0.32],
        [-0.24, 0.48, 0.32],
        [0.24, 0.78, 0.32],
        [0.72, 1.14, 0.32],
      ],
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

    const floatY = Math.sin(t * 1.45 + 2.1) * 0.048
    const idleSway = Math.sin(t * 0.75) * 0.032

    const px = pointerRef.current?.x ?? 0
    const py = pointerRef.current?.y ?? 0

    const lerpSpeed = 1 - Math.exp(-5.5 * dt)
    root.position.y = THREE.MathUtils.lerp(root.position.y, floatY - 0.12, lerpSpeed)
    root.rotation.y = THREE.MathUtils.lerp(root.rotation.y, BASE_YAW + px * MAX_MOUSE_YAW + idleSway, lerpSpeed)
    root.rotation.x = THREE.MathUtils.lerp(root.rotation.x, BASE_PITCH + py * MAX_MOUSE_PITCH, lerpSpeed)

    if (arrowGroupRef.current) {
      arrowGroupRef.current.position.y = Math.sin(t * 1.9) * 0.035
    }

    if (shadowRef.current) {
      const n = (floatY + 0.048) / 0.096
      const s = 1 - n * 0.07
      shadowRef.current.scale.set(s, s, 1)
      shadowRef.current.material.opacity = 0.7 - n * 0.18
    }
  })

  return (
    <group position={[0, -0.04, 0]} scale={0.88}>
      <group ref={rootRef} rotation={[BASE_PITCH, BASE_YAW, 0]}>
        {/* Pedestal base */}
        <mesh position={[0, -0.42, 0]} geometry={resources.baseGeo} material={resources.materials.pedestalMat} />
        <mesh position={[0, -0.305, 0]} rotation={[-Math.PI / 2, 0, 0]} material={resources.materials.gridTopMat}>
          <planeGeometry args={[1.98, 1.1]} />
        </mesh>
        <mesh position={[0, -0.42, 0.65]} geometry={resources.trimGeo} material={resources.materials.chrome} />

        {/* 4 ascending rounded 3D bars */}
        {resources.bars.map((bar, i) => (
          <mesh
            key={`bar-${i}`}
            geometry={bar.geo}
            material={bar.mat}
            position={[bar.x, -0.31 + bar.h / 2, -0.1]}
          />
        ))}

        {/* Floating curved trend arrow ribbon + nodes */}
        <group ref={arrowGroupRef}>
          <mesh geometry={resources.trendGeo} material={resources.materials.chrome} />
          <mesh
            position={[0.84, 1.24, 0.32]}
            rotation={[0, 0, -0.88]}
            geometry={resources.headGeo}
            material={resources.materials.barMint}
          />
          {resources.nodes.map(([x, y, z], i) => (
            <mesh
              key={`node-${i}`}
              position={[x, y, z]}
              geometry={resources.nodeGeo}
              material={i === 3 ? resources.materials.barMint : resources.materials.pedestalMat}
            />
          ))}
        </group>
      </group>

      {resources.shadowTex && (
        <mesh ref={shadowRef} position={[0, -0.86, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.9, 1.9]} />
          <meshBasicMaterial map={resources.shadowTex} transparent opacity={0.65} depthWrite={false} />
        </mesh>
      )}
    </group>
  )
}

export { AnalyticsModel }
