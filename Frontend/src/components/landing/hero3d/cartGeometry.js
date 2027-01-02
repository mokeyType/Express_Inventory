import * as THREE from 'three'

/**
 * Shared geometric helpers for the ExpressInventory procedural 3D shopping cart.
 * Kept pure and lightweight so polygon counts and texture sizes stay strictly bounded.
 */

export const CART_COLORS = {
  chrome: '#e4ecf5',
  wireSilver: '#eef4fb',
  bumperWhite: '#f8fbff',
  mint: '#0ffcbe',
  mintDeep: '#09c998',
  blueBox: '#0e63b3',
  blueDeep: '#094e8f',
  iceBlue: '#d5e7fa',
  whiteBox: '#f7faff',
  tireNavy: '#1a2a3d',
  rimWhite: '#dce8f5',
}

/**
 * Generates a closed rounded-rectangle CatmullRomCurve3 in the XZ plane at a given Y height.
 * Allows linear interpolation between top and bottom basket rims for a crisp tapered cart silhouette.
 */
export function createRoundedRectLoop({ width, depth, radius, y, tiltZ = 0, centerX = 0 }) {
  const hw = width / 2
  const hd = depth / 2
  const r = Math.min(radius, hw * 0.45, hd * 0.45)

  const pts = []
  const cornerSegments = 5
  const corners = [
    { cx: hw - r, cz: hd - r, start: 0, end: Math.PI / 2 },
    { cx: -hw + r, cz: hd - r, start: Math.PI / 2, end: Math.PI },
    { cx: -hw + r, cz: -hd + r, start: Math.PI, end: (3 * Math.PI) / 2 },
    { cx: hw - r, cz: -hd + r, start: (3 * Math.PI) / 2, end: Math.PI * 2 },
  ]

  for (const c of corners) {
    for (let i = 0; i < cornerSegments; i += 1) {
      const t = i / (cornerSegments - 1)
      const angle = c.start + (c.end - c.start) * t
      const x = c.cx + Math.cos(angle) * r + centerX
      const z = c.cz + Math.sin(angle) * r
      const yOffset = tiltZ ? (x / hw) * tiltZ : 0
      pts.push(new THREE.Vector3(x, y + yOffset, z))
    }
  }

  return new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.2)
}

/**
 * Evaluates a point along a tapered basket perimeter (parameter t in [0, 1]) at a rim curve.
 * Used to generate vertical wire ribs that stay flush with the rounded corners.
 */
export function sampleBasketRibEndpoints(bottomCurve, topCurve, count) {
  const ribs = []
  for (let i = 0; i < count; i += 1) {
    const t = i / count
    const p0 = bottomCurve.getPointAt(t)
    const p1 = topCurve.getPointAt(t)
    ribs.push([p0, p1])
  }
  return ribs
}

/**
 * Generates a compact 256×256 procedural CanvasTexture for a product box side/top.
 * Adds crisp satin paper micro-grain, a central translucent shipping tape strip,
 * and a clean minimal barcode/label badge matching ExpressInventory brand aesthetics.
 */
export function createBoxTexture({
  baseColor,
  tapeColor = 'rgba(255, 255, 255, 0.34)',
  labelBg = 'rgba(255, 255, 255, 0.9)',
  labelInk = 'rgba(16, 110, 190, 0.42)',
  hasTape = true,
  hasLabel = true,
}) {
  if (typeof document === 'undefined') return null

  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  // Base matte-satin surface
  ctx.fillStyle = baseColor
  ctx.fillRect(0, 0, size, size)

  // Very subtle tonal vignette for depth inside the basket
  const grad = ctx.createRadialGradient(size * 0.4, size * 0.35, 16, size * 0.5, size * 0.5, size * 0.78)
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.12)')
  grad.addColorStop(1, 'rgba(11, 21, 35, 0.08)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)

  // Crisp subtle shipping tape strip down the center
  if (hasTape) {
    const tapeW = 36
    ctx.fillStyle = tapeColor
    ctx.fillRect((size - tapeW) / 2, 0, tapeW, size)

    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)'
    ctx.fillRect((size - tapeW) / 2, 0, 2, size)
    ctx.fillRect((size + tapeW) / 2 - 2, 0, 2, size)
  }

  // Minimal clean shipping label patch in the corner
  if (hasLabel) {
    const lx = size - 82
    const ly = size - 62
    const lw = 56
    const lh = 38
    ctx.fillStyle = labelBg
    ctx.beginPath()
    ctx.roundRect(lx, ly, lw, lh, 4)
    ctx.fill()

    // Abstract barcode / metadata lines (no legible text)
    ctx.fillStyle = labelInk
    ctx.fillRect(lx + 7, ly + 8, 28, 4)
    ctx.fillRect(lx + 7, ly + 15, 20, 3)

    let bx = lx + 7
    const bars = [2, 1, 3, 1, 2, 2, 1, 2, 1, 3, 1, 2]
    for (let i = 0; i < bars.length; i += 1) {
      if (i % 2 === 0) {
        ctx.fillRect(bx, ly + 23, bars[i] * 1.4, 9)
      }
      bx += bars[i] * 1.9 + 1
    }
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}

/**
 * Generates a soft elliptical radial shadow texture placed beneath the floating cart.
 * Avoids the GPU cost of a multi-pass ContactShadows render target while remaining silky smooth.
 */
export function createSoftShadowTexture() {
  if (typeof document === 'undefined') return null

  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  const grad = ctx.createRadialGradient(size / 2, size / 2, 12, size / 2, size / 2, size / 2)
  grad.addColorStop(0, 'rgba(7, 36, 72, 0.48)')
  grad.addColorStop(0.45, 'rgba(7, 36, 72, 0.22)')
  grad.addColorStop(0.75, 'rgba(7, 36, 72, 0.06)')
  grad.addColorStop(1, 'rgba(7, 36, 72, 0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)

  const texture = new THREE.CanvasTexture(canvas)
  texture.needsUpdate = true
  return texture
}
