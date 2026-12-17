import type { IslandShape } from 'slop3.js/terrain/islands'
import type { MountainPoint } from 'slop3.js/terrain/ridge'

type Height = (x: number, z: number) => number

/** Find the high shoulder of a mesa even when its nominal center is a gorge. */
export function summitNear(origin: MountainPoint, radius: number, ground: Height): MountainPoint {
  let summit = origin, height = ground(...origin)
  for (let step = Math.max(2, radius / 6); step >= 1; step /= 4) {
    const [x, z] = summit
    for (let dz = -6; dz <= 6; dz++) for (let dx = -6; dx <= 6; dx++) {
      const point: MountainPoint = [Math.round(x + dx * step), Math.round(z + dz * step)]
      const y = ground(...point)
      if (y > height) {
        summit = point
        height = y
      }
    }
  }
  return summit
}

/** Sample the narrow chalk crest where radial sections reach the coast. */
export function coastalSummits(outline: IslandShape, ground: Height) {
  const candidates: { point: MountainPoint; height: number }[] = []
  for (let sector = 0; sector < 48; sector++) {
    const angle = sector * Math.PI / 24
    const x = Math.cos(angle) * outline.width / 2, z = Math.sin(angle) * outline.depth / 2
    for (const inland of [14, 19, 26]) {
      let previous = 0
      // Multiple crossings also cover the inner side of ring islands and island groups.
      for (let step = 1; step <= 36; step++) {
        const t = step / 36
        const coast = outline.inlandDistance(x * t, z * t)
        if ((coast >= inland) !== (previous >= inland) && step > 1) {
          let from = t - 1 / 36, to = t
          for (let split = 0; split < 6; split++) {
            const middle = (from + to) * .5
            if ((outline.inlandDistance(x * middle, z * middle) >= inland) === (coast >= inland)) to = middle
            else from = middle
          }
          const position = (from + to) * .5
          const point: MountainPoint = [Math.round(x * position), Math.round(z * position)]
          if (Math.hypot(...point) > 31) candidates.push({ point, height: ground(...point) })
        }
        previous = coast
      }
    }
  }
  const summits: MountainPoint[] = []
  const separation = Math.max(58, Math.min(outline.width, outline.depth) * .12)
  for (const { point } of candidates.sort((a, b) => b.height - a.height)) {
    if (summits.every(([x, z]) => Math.hypot(x - point[0], z - point[1]) >= separation)) summits.push(point)
    if (summits.length === 6) break
  }
  return summits
}
