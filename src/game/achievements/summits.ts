import type { Terrain } from '../../world/terrain'

const heights = new WeakMap<Terrain, number>()

/** Survey real terrain columns. Walking on a missed summit can extend this lower bound. */
export function surveyedSummit(terrain: Terrain): number {
  const cached = heights.get(terrain)
  if (cached !== undefined) return cached
  const measure = (x: number, z: number) => ({
    x, z, height: x >= terrain.minX && x <= terrain.maxX && z >= terrain.minZ && z <= terrain.maxZ
      ? terrain.surface(x, z) + 1 : 0,
  })
  const candidates = terrain.summitHints.map(([x, z]) => measure(Math.round(x), Math.round(z)))
  const strideX = Math.ceil(terrain.width / 24), strideZ = Math.ceil(terrain.depth / 24)
  for (let z = terrain.minZ + Math.floor(strideZ / 2); z <= terrain.maxZ; z += strideZ) {
    for (let x = terrain.minX + Math.floor(strideX / 2); x <= terrain.maxX; x += strideX) candidates.push(measure(x, z))
  }
  const highest = candidates.sort((a, b) => b.height - a.height).slice(0, 6)
  let peak = 0
  for (let point of highest) {
    for (let step = Math.max(1, Math.floor(Math.max(strideX, strideZ) / 4)); step >= 1; step = Math.floor(step / 2)) {
      const { x, z } = point
      for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
        const sample = measure(x + dx * step, z + dz * step)
        if (sample.height > point.height) point = sample
      }
    }
    peak = Math.max(peak, point.height)
  }
  heights.set(terrain, peak)
  return peak
}
