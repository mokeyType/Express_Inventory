import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { CART_COLORS, createSoftShadowTexture } from './cartGeometry'

const BASE_YAW = 0.24
const BASE_PITCH = 0.08
const MAX_MOUSE_YAW = 0.22
const MAX_MOUSE_PITCH = 0.1

/**
 * Generates a crisp 256×256 procedural QR code card texture with rounded navy modules,
 * royal-blue finder centers, and bright mint corner framing accents.
 */
function createQrCardTexture() {
  if (typeof document === 'undefined') return null

  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.fillStyle = '#f8fbff'
  ctx.fillRect(0, 0, size, size)

  // Subtle mint accent corner brackets
  ctx.strokeStyle = '#0ffcbe'
  ctx.lineWidth = 9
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

  // Geometric rounded QR grid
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
        ctx.fillStyle = isFinderCenter ? '#084a87' : '#0b1e36'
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
 * Generates a crisp 256×96 procedural "Payment done" status pill canvas texture.
 */
function createPaidPillTexture() {
  if (typeof document === 'undefined') return null

  const w = 256
  const h = 96
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.fillStyle = '#f8fbff'
  ctx.fillRect(0, 0, w, h)

  // Left mint status circle + crisp checkmark
  ctx.fillStyle = '#0ffcbe'
  ctx.beginPath()
  ctx.arc(46, 48, 22, 0, Math.PI * 2)
  ctx.fill()

  ctx.strokeStyle = '#0b1e36'
  ctx.lineWidth = 6
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(36, 49)
  ctx.lineTo(43, 56)
  ctx.lineTo(57, 40)
  ctx.stroke()

  // Crisp readable "PAID" label & subtle status bar
  ctx.fillStyle = '#0b1e36'
  ctx.font = 'bold 34px Inter, system-ui, -apple-system, sans-serif'
  ctx.textBaseline = 'middle'
  ctx.fillText('PAID', 82, 41)

  ctx.fillStyle = '#084a87'
  ctx.beginPath()
  ctx.roundRect(82, 62, 128, 10, 5)
  ctx.fill()

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

/**
 * Procedural 3D QR Code + Payment Done Status asset matching ExpressInventory's
 * Blue (#106EBE / #084A87) + Mint (#0FFCBE) + White (#FFFFFF) palette.
 * (Kept exported as QrScannerModel so HeroCartCanvas stays cleanly wired.)
 */
function QrScannerModel({ pointerRef }) {
  const rootRef = useRef(null)
  const badgeRef = useRef(null)
  const pillRef = useRef(null)
  const shadowRef = useRef(null)
  const elapsedRef = useRef(0)

  const resources = useMemo(() => {
    const whiteBody = new THREE.MeshStandardMaterial({
      color: '#f2f7fd',
      roughness: 0.28,
      metalness: 0.06,
    })
    const blueFrame = new THREE.MeshStandardMaterial({
      color: '#084a87',
      roughness: 0.28,
      metalness: 0.18,
    })
    const chrome = new THREE.MeshStandardMaterial({
      color: CART_COLORS.chrome,
      roughness: 0.18,
      metalness: 0.9,
    })
    const mintGlow = new THREE.MeshStandardMaterial({
      color: CART_COLORS.mint,
      emissive: CART_COLORS.mint,
      emissiveIntensity: 0.22,
      roughness: 0.24,
      metalness: 0.12,
    })
    const checkDark = new THREE.MeshStandardMaterial({
      color: '#0b1e36',
      roughness: 0.3,
      metalness: 0.12,
    })

    const qrTex = createQrCardTexture()
    const qrFaceMat = new THREE.MeshStandardMaterial({
      map: qrTex,
      roughness: 0.34,
      metalness: 0.04,
    })
    const paidTex = createPaidPillTexture()
    const paidFaceMat = new THREE.MeshStandardMaterial({
      map: paidTex,
      roughness: 0.32,
      metalness: 0.04,
    })
    const shadowTex = createSoftShadowTexture()

    // Chamfered QR card + sleek royal-blue backing border frame
    const cardFrameGeo = new RoundedBoxGeometry(1.42, 1.42, 0.12, 4, 0.12)
    const cardInnerGeo = new RoundedBoxGeometry(1.26, 1.26, 0.14, 3, 0.08)

    // Minimal stand base bar anchoring the QR display
    const baseGeo = new RoundedBoxGeometry(1.18, 0.14, 0.44, 3, 0.06)

    // Floating circular "Payment Done" checkmark disc
    const badgeDiscGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.12, 32)
    const badgeRingGeo = new THREE.TorusGeometry(0.37, 0.042, 14, 36)
    const checkShortGeo = new RoundedBoxGeometry(0.19, 0.085, 0.075, 2, 0.03)
    const checkLongGeo = new RoundedBoxGeometry(0.36, 0.085, 0.075, 2, 0.03)

    // Floating rounded "PAID" status pill
    const pillGeo = new RoundedBoxGeometry(1.12, 0.42, 0.12, 3, 0.09)

    return {
      materials: { whiteBody, blueFrame, chrome, mintGlow, checkDark, qrFaceMat, paidFaceMat },
      textures: [qrTex, paidTex, shadowTex].filter(Boolean),
      geometries: [
        cardFrameGeo,
        cardInnerGeo,
        baseGeo,
        badgeDiscGeo,
        badgeRingGeo,
        checkShortGeo,
        checkLongGeo,
        pillGeo,
      ],
      cardFrameGeo,
      cardInnerGeo,
      baseGeo,
      badgeDiscGeo,
      badgeRingGeo,
      checkShortGeo,
      checkLongGeo,
      pillGeo,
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

    const floatY = Math.sin(t * 1.48 + 0.5) * 0.05
    const idleSway = Math.sin(t * 0.74) * 0.035

    const px = pointerRef.current?.x ?? 0
    const py = pointerRef.current?.y ?? 0

    const lerpSpeed = 1 - Math.exp(-5.5 * dt)
    root.position.y = THREE.MathUtils.lerp(root.position.y, floatY + 0.02, lerpSpeed)
    root.rotation.y = THREE.MathUtils.lerp(
      root.rotation.y,
      BASE_YAW + px * MAX_MOUSE_YAW + idleSway,
      lerpSpeed
    )
    root.rotation.x = THREE.MathUtils.lerp(root.rotation.x, BASE_PITCH + py * MAX_MOUSE_PITCH, lerpSpeed)

    if (badgeRef.current) {
      badgeRef.current.position.y = 0.62 + Math.sin(t * 2.1) * 0.045
      badgeRef.current.rotation.z = Math.sin(t * 1.2) * 0.04
    }

    if (pillRef.current) {
      pillRef.current.position.y = -0.34 + Math.sin(t * 1.85 + 1.0) * 0.035
    }

    if (shadowRef.current) {
      const n = (floatY + 0.05) / 0.1
      const s = 1 - n * 0.07
      shadowRef.current.scale.set(s, s, 1)
      shadowRef.current.material.opacity = 0.68 - n * 0.16
    }
  })

  return (
    <group position={[0, -0.06, 0]} scale={0.94}>
      <group ref={rootRef} rotation={[BASE_PITCH, BASE_YAW, 0]}>
        {/* Main rounded QR display card with sleek royal-blue bevel frame */}
        <group position={[-0.14, 0.1, -0.06]}>
          <mesh geometry={resources.cardFrameGeo} material={resources.materials.blueFrame} />
          <mesh geometry={resources.cardInnerGeo} material={resources.materials.whiteBody} />
          {/* Front & back QR code faces */}
          <mesh position={[0, 0, 0.075]} material={resources.materials.qrFaceMat}>
            <planeGeometry args={[1.1, 1.1]} />
          </mesh>
          <mesh
            position={[0, 0, -0.075]}
            rotation={[0, Math.PI, 0]}
            material={resources.materials.qrFaceMat}
          >
            <planeGeometry args={[1.1, 1.1]} />
          </mesh>
        </group>

        {/* Minimal royal-blue stand base anchoring the QR card */}
        <mesh position={[-0.14, -0.68, -0.06]} geometry={resources.baseGeo} material={resources.materials.blueFrame} />

        {/* Floating mint circular "Payment Done" checkmark badge */}
        <group ref={badgeRef} position={[0.58, 0.62, 0.24]} rotation={[0, -0.1, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} geometry={resources.badgeDiscGeo} material={resources.materials.mintGlow} />
          <mesh geometry={resources.badgeRingGeo} material={resources.materials.chrome} />
          {/* Crisp 3D dark-navy checkmark on front face */}
          <mesh position={[-0.08, -0.03, 0.065]} rotation={[0, 0, -0.78]} geometry={resources.checkShortGeo} material={resources.materials.checkDark} />
          <mesh position={[0.07, 0.02, 0.065]} rotation={[0, 0, 0.78]} geometry={resources.checkLongGeo} material={resources.materials.checkDark} />
        </group>

        {/* Floating "PAID" confirmation status pill */}
        <group ref={pillRef} position={[0.48, -0.34, 0.28]} rotation={[0, -0.12, 0.02]}>
          <mesh geometry={resources.pillGeo} material={resources.materials.whiteBody} />
          <mesh position={[0, 0, 0.064]} material={resources.materials.paidFaceMat}>
            <planeGeometry args={[1.0, 0.36]} />
          </mesh>
        </group>
      </group>

      {resources.shadowTex && (
        <mesh ref={shadowRef} position={[0, -0.92, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.5, 1.7]} />
          <meshBasicMaterial map={resources.shadowTex} transparent opacity={0.64} depthWrite={false} />
        </mesh>
      )}
    </group>
  )
}

export { QrScannerModel }
