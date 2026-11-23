import type { IslandOutline } from './island-outlines'
import { smoothRelief } from './island-relief'

type Point = readonly [number, number]
export const ARCHIPELAGO_CENTERS = [[0, 21], [-61, -58], [62, -58]] as const
const TWIN_CENTERS = [[-39, 8], [38, -10]] as const

export const atollRadius = (u: number, v: number, stretch: number) => Math.hypot(u / (1.11 + .09 * stretch), v + 43)

const cross = (u: number, v: number, a: Point, b: Point) => (b[0] - a[0]) * (v - a[1]) - (b[1] - a[1]) * (u - a[0])

function segmentDistance(u: number, v: number, a: Point, b: Point) {
  const dx = b[0] - a[0], dz = b[1] - a[1]
  const t = Math.min(1, Math.max(0, ((u - a[0]) * dx + (v - a[1]) * dz) / (dx ** 2 + dz ** 2)))
  return Math.hypot(u - a[0] - t * dx, v - a[1] - t * dz)
}

/** Keep a shared bank underneath island groups and enclosed lagoons. */
export function submarineShelf(layout: IslandOutline, u: number, v: number, stretch: number) {
  if (layout === 'atoll') return 1 - smoothRelief(26, 49, atollRadius(u, v, stretch))
  if (layout === 'twin') return 1 - smoothRelief(15, 39, segmentDistance(u, v, ...TWIN_CENTERS))
  if (layout !== 'archipelago') return 0
  const [a, b, c] = ARCHIPELAGO_CENTERS
  const ab = cross(u, v, a, b), bc = cross(u, v, b, c), ca = cross(u, v, c, a)
  if ((ab >= 0 && bc >= 0 && ca >= 0) || (ab <= 0 && bc <= 0 && ca <= 0)) return 1
  const distance = Math.min(segmentDistance(u, v, a, b), segmentDistance(u, v, b, c), segmentDistance(u, v, c, a))
  return 1 - smoothRelief(14, 38, distance)
}
