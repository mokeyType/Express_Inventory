import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {
  CART_COLORS,
  createBoxTexture,
  createRoundedRectLoop,
  createSoftShadowTexture,
  sampleBasketRibEndpoints,
} from './cartGeometry'

const BASE_YAW = -0.58
const BASE_PITCH = 0.08
const MAX_MOUSE_YAW = 0.24
const MAX_MOUSE_PITCH = 0.1

/**
 * Single articulated swivel caster wheel with mounting plate, curved fork,
 * dark slate-navy rubber tire, white inner rim, and bright mint (#0FFCBE) hub cap.
 */
function CasterWheel({ position, swivel = -0.18, materials }) {
  const wheelY = -0.165
  const wheelZOffset = -0.048

  return (
    <group position={position} rotation={[0, swivel, 0]}>
      {/* Circular swivel top mounting plate */}
      <mesh position={[0, 0.012, 0]} material={materials.chrome}>
        <cylinderGeometry args={[0.072, 0.072, 0.022, 18]} />
      </mesh>
      <mesh position={[0, -0.008, 0]} material={materials.chrome}>
        <cylinderGeometry args={[0.052, 0.056, 0.026, 16]} />
      </mesh>

      {/* Left & right angled fork cheeks */}
      {[-0.046, 0.046].map((zSide) => (
        <mesh
          key={zSide}
          position={[wheelZOffset * 0.55, -0.082, zSide]}
          rotation={[0, 0, -0.34]}
          material={materials.chrome}
        >
          <boxGeometry args={[0.058, 0.165, 0.016]} />
        </mesh>
      ))}

      {/* Fork crown bridge */}
      <mesh position={[-0.012, -0.028, 0]} material={materials.chrome}>
        <boxGeometry args={[0.074, 0.024, 0.106]} />
      </mesh>

      {/* Wheel assembly */}
      <group position={[wheelZOffset, wheelY, 0]} rotation={[Math.PI / 2, 0, 0]}>
        {/* Matte slate-navy rubber tire */}
        <mesh material={materials.tire}>
          <torusGeometry args={[0.106, 0.042, 14, 28]} />
        </mesh>
        {/* Solid tire core */}
        <mesh material={materials.tire}>
          <cylinderGeometry args={[0.112, 0.112, 0.052, 24]} />
        </mesh>
        {/* Inner rim ring */}
        <mesh material={materials.rimWhite}>
          <cylinderGeometry args={[0.076, 0.076, 0.058, 22]} />
        </mesh>
        {/* Bright mint (#0FFCBE) hub cap */}
        <mesh material={materials.mint}>
          <cylinderGeometry args={[0.056, 0.056, 0.064, 20]} />
        </mesh>
        {/* Metallic axle bolt */}
        <mesh material={materials.chrome}>
          <cylinderGeometry args={[0.016, 0.016, 0.078, 12]} />
        </mesh>
      </group>
    </group>
  )
}

/**
 * Procedural Blender-style ExpressInventory shopping cart containing 5 beveled product boxes.
 * Materials strictly adhere to the Blue (#106EBE) + Mint (#0FFCBE) + White (#FFFFFF) system.
 */
function HeroCartModel({ pointerRef }) {
  const rootRef = useRef(null)
  const shadowRef = useRef(null)
  const elapsedRef = useRef(0)

  const resources = useMemo(() => {
    // --- Shared PBR materials ---
    const chrome = new THREE.MeshStandardMaterial({
      color: CART_COLORS.chrome,
      metalness: 0.9,
      roughness: 0.2,
    })

    const wire = new THREE.MeshStandardMaterial({
      color: CART_COLORS.wireSilver,
      metalness: 0.62,
      roughness: 0.26,
    })

    const bumperWhite = new THREE.MeshStandardMaterial({
      color: CART_COLORS.bumperWhite,
      metalness: 0.05,
      roughness: 0.28,
    })

    const mint = new THREE.MeshStandardMaterial({
      color: CART_COLORS.mint,
      metalness: 0.14,
      roughness: 0.34,
    })

    const tire = new THREE.MeshStandardMaterial({
      color: CART_COLORS.tireNavy,
      metalness: 0.06,
      roughness: 0.78,
    })

    const rimWhite = new THREE.MeshStandardMaterial({
      color: CART_COLORS.rimWhite,
      metalness: 0.18,
      roughness: 0.36,
    })

    // --- Procedural 256×256 box canvas textures ---
    const whiteTex = createBoxTexture({
      baseColor: '#edf4fc',
      tapeColor: 'rgba(16, 110, 190, 0.2)',
      labelBg: 'rgba(255, 255, 255, 0.96)',
      labelInk: 'rgba(16, 110, 190, 0.56)',
    })
    const blueTex = createBoxTexture({
      baseColor: CART_COLORS.blueBox,
      tapeColor: 'rgba(255, 255, 255, 0.28)',
      labelBg: 'rgba(255, 255, 255, 0.88)',
      labelInk: 'rgba(16, 110, 190, 0.55)',
    })
    const mintTex = createBoxTexture({
      baseColor: CART_COLORS.mint,
      tapeColor: 'rgba(255, 255, 255, 0.42)',
      labelBg: 'rgba(255, 255, 255, 0.92)',
      labelInk: 'rgba(11, 21, 35, 0.38)',
    })
    const iceTex = createBoxTexture({
      baseColor: CART_COLORS.iceBlue,
      tapeColor: 'rgba(255, 255, 255, 0.42)',
      labelBg: 'rgba(255, 255, 255, 0.92)',
      labelInk: 'rgba(16, 110, 190, 0.45)',
    })
    const shadowTex = createSoftShadowTexture()

    const boxWhiteMat = new THREE.MeshStandardMaterial({
      map: whiteTex,
      roughness: 0.46,
      metalness: 0.04,
    })
    const boxBlueMat = new THREE.MeshStandardMaterial({
      map: blueTex,
      roughness: 0.38,
      metalness: 0.08,
    })
    const boxMintMat = new THREE.MeshStandardMaterial({
      map: mintTex,
      roughness: 0.38,
      metalness: 0.06,
    })
    const boxIceMat = new THREE.MeshStandardMaterial({
      map: iceTex,
      roughness: 0.48,
      metalness: 0.04,
    })

    // --- Chassis tubular frame geometry (left & right symmetric side loops) ---
    const frameGeos = []
    for (const zSide of [-0.54, 0.54]) {
      const sideCurve = new THREE.CatmullRomCurve3(
        [
          new THREE.Vector3(0.9, -0.58, zSide),
          new THREE.Vector3(0.18, -0.58, zSide),
          new THREE.Vector3(-0.72, -0.58, zSide),
          new THREE.Vector3(-0.92, -0.46, zSide),
          new THREE.Vector3(-0.82, -0.28, zSide),
          new THREE.Vector3(-0.62, -0.18, zSide),
          new THREE.Vector3(-0.8, 0.32, zSide),
          new THREE.Vector3(-0.98, 0.92, zSide),
          new THREE.Vector3(-1.12, 1.06, zSide),
        ],
        false,
        'catmullrom',
        0.35
      )
      frameGeos.push(new THREE.TubeGeometry(sideCurve, 44, 0.04, 12, false))

      // Mid angled riser strut supporting the front-half of the basket
      const riserCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.32, -0.56, zSide),
        new THREE.Vector3(0.18, -0.34, zSide * 0.96),
        new THREE.Vector3(0.08, -0.06, zSide * 0.9),
      ])
      frameGeos.push(new THREE.TubeGeometry(riserCurve, 14, 0.032, 10, false))

      // Rear inner support diagonal strut
      const rearBraceCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.24, -0.56, zSide),
        new THREE.Vector3(-0.46, -0.32, zSide * 0.96),
        new THREE.Vector3(-0.64, -0.08, zSide * 0.92),
      ])
      frameGeos.push(new THREE.TubeGeometry(rearBraceCurve, 14, 0.03, 10, false))
    }

    // Front lower bumper rail connecting left & right bottom rails
    const frontRailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.9, -0.58, -0.54),
      new THREE.Vector3(1.02, -0.58, -0.38),
      new THREE.Vector3(1.02, -0.58, 0.38),
      new THREE.Vector3(0.9, -0.58, 0.54),
    ])
    frameGeos.push(new THREE.TubeGeometry(frontRailCurve, 22, 0.04, 12, false))

    // Rear lower cross axle bar
    const rearRailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.72, -0.58, -0.54),
      new THREE.Vector3(-0.72, -0.58, 0.54),
    ])
    frameGeos.push(new THREE.TubeGeometry(rearRailCurve, 4, 0.036, 10, false))

    // Lower front flat metallic tray plate
    const trayPlateGeo = new RoundedBoxGeometry(0.32, 0.028, 0.98, 2, 0.01)

    // --- Tapered basket rims (bottom, lower-mid, upper-mid, top) ---
    const bottomLoop = createRoundedRectLoop({
      width: 1.54,
      depth: 0.94,
      radius: 0.14,
      y: -0.08,
      centerX: 0.12,
    })
    const topLoop = createRoundedRectLoop({
      width: 1.88,
      depth: 1.18,
      radius: 0.17,
      y: 0.88,
      tiltZ: -0.09,
      centerX: 0.1,
    })
    const midLowLoop = createRoundedRectLoop({
      width: 1.66,
      depth: 1.02,
      radius: 0.15,
      y: 0.24,
      tiltZ: -0.03,
      centerX: 0.11,
    })
    const midHighLoop = createRoundedRectLoop({
      width: 1.78,
      depth: 1.1,
      radius: 0.16,
      y: 0.56,
      tiltZ: -0.06,
      centerX: 0.1,
    })

    const rimGeos = [
      new THREE.TubeGeometry(topLoop, 48, 0.036, 10, true),
      new THREE.TubeGeometry(bottomLoop, 40, 0.022, 8, true),
      new THREE.TubeGeometry(midLowLoop, 40, 0.013, 6, true),
      new THREE.TubeGeometry(midHighLoop, 40, 0.013, 6, true),
    ]

    // Vertical ribs around the entire tapered perimeter
    const ribEndpoints = sampleBasketRibEndpoints(bottomLoop, topLoop, 30)
    const ribGeos = ribEndpoints.map(([p0, p1]) => {
      const curve = new THREE.LineCurve3(p0, p1)
      return new THREE.TubeGeometry(curve, 1, 0.012, 6, false)
    })

    // Bottom wire deck ribs running lengthwise
    const deckGeos = []
    for (let i = -4; i <= 4; i += 1) {
      const z = i * 0.095
      const curve = new THREE.LineCurve3(
        new THREE.Vector3(-0.62, -0.08, z),
        new THREE.Vector3(0.86, -0.08, z)
      )
      deckGeos.push(new THREE.TubeGeometry(curve, 1, 0.011, 6, false))
    }

    // Rear folding child-seat gate & distinctive arched loop handle
    const seatFrameCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.78, 0.88, -0.42),
      new THREE.Vector3(-0.74, 0.88, -0.2),
      new THREE.Vector3(-0.74, 1.0, -0.14),
      new THREE.Vector3(-0.74, 1.06, 0),
      new THREE.Vector3(-0.74, 1.0, 0.14),
      new THREE.Vector3(-0.74, 0.88, 0.2),
      new THREE.Vector3(-0.78, 0.88, 0.42),
    ])
    const seatFrameGeo = new THREE.TubeGeometry(seatFrameCurve, 28, 0.022, 8, false)

    // --- Ergonomic white corner bumpers wrapping the front upper corners ---
    const bumperGeo = new RoundedBoxGeometry(0.24, 0.11, 0.22, 3, 0.04)

    // --- Rounded product boxes inside the basket (zero clipping, beveled edges catch studio highlights) ---
    const boxes = [
      {
        geo: new RoundedBoxGeometry(0.56, 0.48, 0.44, 3, 0.042),
        mat: boxMintMat,
        pos: [0.32, 0.18, 0.18],
        rot: [0, -0.03, 0],
      },
      {
        geo: new RoundedBoxGeometry(0.62, 0.56, 0.46, 3, 0.044),
        mat: boxIceMat,
        pos: [-0.28, 0.22, -0.06],
        rot: [0, 0.04, 0],
      },
      {
        geo: new RoundedBoxGeometry(0.4, 0.42, 0.34, 3, 0.04),
        mat: boxWhiteMat,
        pos: [0.63, 0.15, -0.25],
        rot: [0, 0.06, 0],
      },
      {
        geo: new RoundedBoxGeometry(0.5, 0.42, 0.44, 3, 0.042),
        mat: boxWhiteMat,
        pos: [-0.22, 0.71, 0.04],
        rot: [0.02, -0.14, 0.03],
      },
      {
        geo: new RoundedBoxGeometry(0.5, 0.36, 0.42, 3, 0.04),
        mat: boxBlueMat,
        pos: [0.34, 0.6, 0.14],
        rot: [-0.02, 0.14, -0.02],
      },
    ]

    return {
      materials: { chrome, wire, bumperWhite, mint, tire, rimWhite, boxWhiteMat, boxBlueMat, boxMintMat, boxIceMat },
      textures: [whiteTex, blueTex, mintTex, iceTex, shadowTex].filter(Boolean),
      frameGeos,
      trayPlateGeo,
      rimGeos,
      ribGeos,
      deckGeos,
      seatFrameGeo,
      bumperGeo,
      boxes,
      shadowTex,
    }
  }, [])

  // Dispose procedurally created geometries, materials, and canvas textures on unmount
  useEffect(() => {
    return () => {
      resources.frameGeos.forEach((g) => g.dispose())
      resources.trayPlateGeo.dispose()
      resources.rimGeos.forEach((g) => g.dispose())
      resources.ribGeos.forEach((g) => g.dispose())
      resources.deckGeos.forEach((g) => g.dispose())
      resources.seatFrameGeo.dispose()
      resources.bumperGeo.dispose()
      resources.boxes.forEach((b) => b.geo.dispose())
      Object.values(resources.materials).forEach((m) => m.dispose())
      resources.textures.forEach((t) => t.dispose())
    }
  }, [resources])

  // Gentle floating bob + smooth mouse-responsive spring rotation (clamped delta avoids tab-switch jump)
  useFrame((_state, delta) => {
    const root = rootRef.current
    if (!root) return

    const dt = Math.min(delta, 0.05)
    elapsedRef.current += dt
    const t = elapsedRef.current
    const floatY = Math.sin(t * 1.45) * 0.048
    const idleSway = Math.sin(t * 0.72) * 0.028

    const px = pointerRef.current?.x ?? 0
    const py = pointerRef.current?.y ?? 0

    const targetYaw = BASE_YAW + px * MAX_MOUSE_YAW + idleSway
    const targetPitch = BASE_PITCH + py * MAX_MOUSE_PITCH
    const targetRoll = Math.sin(t * 0.9) * 0.01 - px * 0.025

    const lerpSpeed = 1 - Math.exp(-5.5 * dt)
    root.position.y = THREE.MathUtils.lerp(root.position.y, floatY + 0.04, lerpSpeed)
    root.rotation.y = THREE.MathUtils.lerp(root.rotation.y, targetYaw, lerpSpeed)
    root.rotation.x = THREE.MathUtils.lerp(root.rotation.x, targetPitch, lerpSpeed)
    root.rotation.z = THREE.MathUtils.lerp(root.rotation.z, targetRoll, lerpSpeed)

    if (shadowRef.current) {
      const normalizedHeight = (floatY + 0.048) / 0.096
      const scale = 1.0 - normalizedHeight * 0.07
      shadowRef.current.scale.set(scale, scale, 1)
      shadowRef.current.material.opacity = 0.84 - normalizedHeight * 0.2
    }
  })

  return (
    <group position={[0.08, -0.06, 0]} scale={0.86}>
      {/* Floating cart body */}
      <group ref={rootRef} rotation={[BASE_PITCH, BASE_YAW, 0]}>
        {/* Brushed chrome tubular frame */}
        {resources.frameGeos.map((geo, i) => (
          <mesh key={`frame-${i}`} geometry={geo} material={resources.materials.chrome} />
        ))}

        {/* Front lower flat tray plate & bolts */}
        <mesh
          position={[0.72, -0.57, 0]}
          geometry={resources.trayPlateGeo}
          material={resources.materials.chrome}
        />
        {[-0.4, 0.4].map((z) => (
          <mesh key={`bolt-${z}`} position={[0.72, -0.548, z]} material={resources.materials.bumperWhite}>
            <cylinderGeometry args={[0.026, 0.026, 0.016, 12]} />
          </mesh>
        ))}

        {/* Basket rims & wire lattice */}
        {resources.rimGeos.map((geo, i) => (
          <mesh key={`rim-${i}`} geometry={geo} material={resources.materials.wire} />
        ))}
        {resources.ribGeos.map((geo, i) => (
          <mesh key={`rib-${i}`} geometry={geo} material={resources.materials.wire} />
        ))}
        {resources.deckGeos.map((geo, i) => (
          <mesh key={`deck-${i}`} geometry={geo} material={resources.materials.wire} />
        ))}

        {/* Rear folding seat bar */}
        <mesh geometry={resources.seatFrameGeo} material={resources.materials.chrome} />

        {/* Crisp white front corner bumpers */}
        {[-0.56, 0.56].map((z) => (
          <mesh
            key={`bumper-${z}`}
            position={[0.98, 0.79, z]}
            geometry={resources.bumperGeo}
            material={resources.materials.bumperWhite}
          />
        ))}

        {/* Bright mint (#0FFCBE) soft-touch ergonomic handle grip + end collars */}
        <group position={[-1.12, 1.07, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={resources.materials.mint}>
            <cylinderGeometry args={[0.056, 0.056, 1.04, 20]} />
          </mesh>
          {[-0.52, 0.52].map((z) => (
            <group key={`collar-${z}`} position={[0.02, -0.02, z]}>
              <mesh rotation={[0, 0, 0.5]} material={resources.materials.mint}>
                <cylinderGeometry args={[0.068, 0.062, 0.16, 18]} />
              </mesh>
              <mesh position={[-0.02, 0.02, z > 0 ? 0.04 : -0.04]} material={resources.materials.mint}>
                <sphereGeometry args={[0.068, 16, 12]} />
              </mesh>
            </group>
          ))}
        </group>

        {/* 4 articulated swivel caster wheels */}
        <CasterWheel position={[0.76, -0.605, 0.52]} swivel={-0.16} materials={resources.materials} />
        <CasterWheel position={[0.76, -0.605, -0.52]} swivel={-0.16} materials={resources.materials} />
        <CasterWheel position={[-0.62, -0.605, 0.52]} swivel={-0.12} materials={resources.materials} />
        <CasterWheel position={[-0.62, -0.605, -0.52]} swivel={-0.12} materials={resources.materials} />

        {/* 5 beveled retail product boxes nestled cleanly inside the basket */}
        {resources.boxes.map((box, i) => (
          <mesh
            key={`box-${i}`}
            geometry={box.geo}
            material={box.mat}
            position={box.pos}
            rotation={box.rot}
          />
        ))}
      </group>

      {/* Lightweight grounded contact shadow (syncs with bobbing height) */}
      {resources.shadowTex && (
        <mesh ref={shadowRef} position={[0, -0.98, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[3.2, 2.15]} />
          <meshBasicMaterial map={resources.shadowTex} transparent opacity={0.82} depthWrite={false} />
        </mesh>
      )}
    </group>
  )
}

export { HeroCartModel }
