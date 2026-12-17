import { insideIsland, type Vec3 } from './grid'
import type { MountainPoint } from 'slop3.js/terrain/ridge'
import { WATERLINE } from './ocean'
import type { Terrain } from './terrain'

function highestNear([px, pz]: MountainPoint, radius: number, surface: (x: number, z: number) => number): Vec3 {
  let best: Vec3 = [Math.round(px), surface(Math.round(px), Math.round(pz)), Math.round(pz)]
  for (const step of [Math.max(4, Math.floor(radius / 5)), 4, 1]) {
    const [x, , z] = best
    for (let dz = -5; dz <= 5; dz++) for (let dx = -5; dx <= 5; dx++) {
      const sx = x + dx * step, sz = z + dz * step, y = surface(sx, sz)
      if (y > best[1]) best = [sx, y, sz]
    }
  }
  for (let attempt = 0; attempt < 12; attempt++) {
    const [x, y, z] = best
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
      const height = surface(x + dx, z + dz)
      if (height > best[1]) best = [x + dx, height, z + dz]
    }
    if (best[1] === y) break
  }
  return best
}

/** Resolve peak hints against actual terrain and reject low bumps and duplicate shoulders. */
export function surveyAlpineSummits(terrain: Terrain) {
  const span = Math.min(terrain.width, terrain.depth)
  const radius = Math.max(23, Math.min(92, Math.round(span / 28)))
  const surface = (x: number, z: number) => insideIsland(x, z, terrain.width, terrain.depth) ? terrain.surface(x, z) : WATERLINE
  const peaks = terrain.alpineSummitHints.map(point => highestNear(point, radius, surface))
  const results: Vec3[] = []
  for (const [x, y, z] of peaks.sort((a, b) => b[1] - a[1])) {
    if (y < WATERLINE + 58 || results.some(([px, , pz]) => Math.hypot(x - px, z - pz) < radius * 1.42)) continue
    const ring = Array.from({ length: 12 }, (_, i) => {
      const angle = i * Math.PI / 6
      return surface(Math.round(x + Math.cos(angle) * radius), Math.round(z + Math.sin(angle) * radius))
    }).sort((a, b) => a - b)
    if (y - ring[8] >= 7) results.push([x, y, z])
  }
  return results
}
