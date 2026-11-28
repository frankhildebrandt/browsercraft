import type { MeshTemplate } from './pixel-mesh'

/** One elliptical cross-section around the vertical axis. */
export interface Ring {
  y: number
  /** Half width along x and half depth along z. */
  radius: readonly [x: number, z: number]
  /** Offset of the section center in the x/z plane. */
  center?: readonly [x: number, z: number]
  /** Swatch of the band between this ring and the next one. */
  swatch?: number
}

/**
 * Sweep elliptical rings from bottom to top into an outward-facing mesh template.
 * Rings with a zero radius collapse to a pole, which rounds the ends; `open` leaves both ends uncapped.
 */
export function loft(rings: readonly Ring[], sides = 10, capSwatch = 0, open = false): MeshTemplate {
  const points: number[] = []
  const triangles: number[] = []
  for (const { y, radius: [rx, rz], center: [cx, cz] = [0, 0] } of rings) {
    for (let side = 0; side < sides; side++) {
      const angle = side / sides * Math.PI * 2
      points.push(cx + Math.cos(angle) * rx, y, cz + Math.sin(angle) * rz)
    }
  }
  for (let row = 0; row < rings.length - 1; row++) {
    const swatch = rings[row].swatch ?? 0
    for (let side = 0; side < sides; side++) {
      const a = row * sides + side, b = row * sides + (side + 1) % sides
      triangles.push(a, b + sides, b, swatch, a, a + sides, b + sides, swatch)
    }
  }
  const cap = (row: number, upward: boolean) => {
    const first = row * sides
    for (let side = 1; side < sides - 1; side++) {
      if (upward) triangles.push(first, first + side + 1, first + side, capSwatch)
      else triangles.push(first, first + side, first + side + 1, capSwatch)
    }
  }
  if (!open) {
    cap(0, false)
    cap(rings.length - 1, true)
  }
  return { points, triangles }
}
