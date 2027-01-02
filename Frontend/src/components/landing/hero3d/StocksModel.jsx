import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { CART_COLORS, createBoxTexture, createSoftShadowTexture } from './cartGeometry'

const BASE_YAW = -0.62
const BASE_PITCH = 0.14
const MAX_MOUSE_YAW = 0.24
const MAX_MOUSE_PITCH = 0.1

/**
 * Procedural 3D Stocks asset matching the ExpressInventory cart palette:
 * minimalist white/ice-blue pallet platform supporting neatly stacked beveled
 * inventory boxes in white, royal blue (#106EBE), ice blue, and mint (#0FFCBE).
 */
function StocksModel({ pointerRef }) {
  const rootRef = useRef(null)
  const floatChipRef = useRef(null)
  const shadowRef = useRef(null)
  const elapsedRef = useRef(0)

  const resources = useMemo(() => {
    const palletMat = new THREE.MeshStandardMaterial({
      color: '#edf4fc',
      roughness: 0.34,
      metalness: 0.08,
    })
    const chrome = new THREE.MeshStandardMaterial({
      color: CART_COLORS.chrome,
      roughness: 0.2,
      metalness: 0.88,
    })
    const mintGlow = new THREE.MeshStandardMaterial({
      color: CART_COLORS.mint,
      roughness: 0.28,
      metalness: 0.12,
    })

    const blueTex = createBoxTexture({
      baseColor: CART_COLORS.blueBox,
      tapeColor: 'rgba(255, 255, 255, 0.3)',
      labelBg: 'rgba(255, 255, 255, 0.92)',
      labelInk: 'rgba(16, 110, 190, 0.56)',
    })
    const iceTex = createBoxTexture({
      baseColor: CART_COLORS.iceBlue,
      tapeColor: 'rgba(255, 255, 255, 0.45)',
      labelBg: 'rgba(255, 255, 255, 0.94)',
      labelInk: 'rgba(16, 110, 190, 0.5)',
    })
    const whiteTex = createBoxTexture({
      baseColor: '#f3f8fe',
      tapeColor: 'rgba(16, 110, 190, 0.18)',
      labelBg: 'rgba(234, 244, 252, 0.96)',
      labelInk: 'rgba(16, 110, 190, 0.55)',
    })
    const mintTex = createBoxTexture({
      baseColor: CART_COLORS.mint,
      tapeColor: 'rgba(255, 255, 255, 0.44)',
      labelBg: 'rgba(255, 255, 255, 0.94)',
      labelInk: 'rgba(11, 21, 35, 0.42)',
    })
    const shadowTex = createSoftShadowTexture()

    const blueMat = new THREE.MeshStandardMaterial({ map: blueTex, roughness: 0.38, metalness: 0.08 })
    const iceMat = new THREE.MeshStandardMaterial({ map: iceTex, roughness: 0.44, metalness: 0.04 })
    const whiteMat = new THREE.MeshStandardMaterial({ map: whiteTex, roughness: 0.42, metalness: 0.04 })
    const mintMat = new THREE.MeshStandardMaterial({ map: mintTex, roughness: 0.36, metalness: 0.06 })

    // Sleek pallet base + 3 support skids + brushed chrome front strip
    const deckGeo = new RoundedBoxGeometry(2.04, 0.12, 1.72, 3, 0.04)
    const skidGeo = new RoundedBoxGeometry(0.28, 0.14, 1.66, 2, 0.03)
    const trimGeo = new RoundedBoxGeometry(1.9, 0.04, 0.06, 2, 0.015)

    // 5 non-overlapping stacked rounded inventory boxes
    const boxes = [
      { geo: new RoundedBoxGeometry(0.84, 0.66, 0.72, 3, 0.05), mat: blueMat, pos: [-0.42, 0.08, 0.34], rot: [0, 0.02, 0] },
      { geo: new RoundedBoxGeometry(0.76, 0.6, 0.68, 3, 0.05), mat: iceMat, pos: [0.46, 0.05, 0.36], rot: [0, -0.04, 0] },
      { geo: new RoundedBoxGeometry(1.06, 0.72, 0.66, 3, 0.05), mat: whiteMat, pos: [-0.14, 0.11, -0.44], rot: [0, 0.01, 0] },
      { geo: new RoundedBoxGeometry(0.68, 0.56, 0.64, 3, 0.05), mat: mintMat, pos: [-0.36, 0.75, -0.08], rot: [0, -0.08, 0] },
      { geo: new RoundedBoxGeometry(0.64, 0.48, 0.58, 3, 0.045), mat: whiteMat, pos: [0.42, 0.59, 0.24], rot: [0, 0.1, 0] },
    ]

    const miniChipGeo = new RoundedBoxGeometry(0.28, 0.28, 0.28, 3, 0.045)

    return {
      materials: { palletMat, chrome, mintGlow, blueMat, iceMat, whiteMat, mintMat },
      textures: [blueTex, iceTex, whiteTex, mintTex, shadowTex].filter(Boolean),
      geometries: [deckGeo, skidGeo, trimGeo, miniChipGeo, ...boxes.map((b) => b.geo)],
      deckGeo,
      skidGeo,
      trimGeo,
      miniChipGeo,
      boxes,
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

    const floatY = Math.sin(t * 1.4 + 1.2) * 0.048
    const idleSway = Math.sin(t * 0.72) * 0.032

    const px = pointerRef.current?.x ?? 0
    const py = pointerRef.current?.y ?? 0

    const lerpSpeed = 1 - Math.exp(-5.5 * dt)
    root.position.y = THREE.MathUtils.lerp(root.position.y, floatY - 0.04, lerpSpeed)
    root.rotation.y = THREE.MathUtils.lerp(root.rotation.y, BASE_YAW + px * MAX_MOUSE_YAW + idleSway, lerpSpeed)
    root.rotation.x = THREE.MathUtils.lerp(root.rotation.x, BASE_PITCH + py * MAX_MOUSE_PITCH, lerpSpeed)

    if (floatChipRef.current) {
      floatChipRef.current.position.y = 1.02 + Math.sin(t * 2.1) * 0.06
      floatChipRef.current.rotation.y = t * 0.55
    }

    if (shadowRef.current) {
      const n = (floatY + 0.048) / 0.096
      const s = 1 - n * 0.07
      shadowRef.current.scale.set(s, s, 1)
      shadowRef.current.material.opacity = 0.72 - n * 0.18
    }
  })

  return (
    <group position={[0, -0.1, 0]} scale={0.9}>
      <group ref={rootRef} rotation={[BASE_PITCH, BASE_YAW, 0]}>
        {/* Minimalist pallet deck & skids */}
        <mesh position={[0, -0.31, 0]} geometry={resources.deckGeo} material={resources.materials.palletMat} />
        {[-0.78, 0, 0.78].map((x) => (
          <mesh key={x} position={[x, -0.43, 0]} geometry={resources.skidGeo} material={resources.materials.palletMat} />
        ))}
        <mesh position={[0, -0.31, 0.85]} geometry={resources.trimGeo} material={resources.materials.chrome} />

        {/* Stacked beveled inventory boxes */}
        {resources.boxes.map((box, i) => (
          <mesh key={`stock-box-${i}`} geometry={box.geo} material={box.mat} position={box.pos} rotation={box.rot} />
        ))}

        {/* Small floating mint cube accent conveying live stock additions */}
        <mesh
          ref={floatChipRef}
          position={[0.56, 1.02, -0.46]}
          rotation={[0.25, 0.4, 0.18]}
          geometry={resources.miniChipGeo}
          material={resources.materials.mintGlow}
        />
      </group>

      {resources.shadowTex && (
        <mesh ref={shadowRef} position={[0, -0.88, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.9, 2.2]} />
          <meshBasicMaterial map={resources.shadowTex} transparent opacity={0.68} depthWrite={false} />
        </mesh>
      )}
    </group>
  )
}

export { StocksModel }
