import type { Vec3 } from './grid'
import type { MountainPoint } from 'slop3.js/terrain/ridge'

type Ground = (x: number, z: number) => Vec3 | undefined
const joins = (a: Vec3, b?: Vec3) => b !== undefined && Math.abs(a[1] - b[1]) <= 1

/** Digitize a dry route into face-connected steps while preserving the surveyed grade. */
export function traceTrail(points: readonly MountainPoint[], ground: Ground) {
  const start = ground(Math.round(points[0][0]), Math.round(points[0][1]))
  if (!start) return
  const cells: Vec3[] = [start]
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1], [endX, endZ] = points[i]
    const dx = endX - x, dz = endZ - z
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz))))
    for (let step = 1; step <= steps; step++) {
      const px = Math.round(x + dx * step / steps), pz = Math.round(z + dz * step / steps)
      const from = cells.at(-1)!
      if (px === from[0] && pz === from[2]) continue
      const to = ground(px, pz)
      if (!to) return
      if (px !== from[0] && pz !== from[2]) {
        const corners = [ground(px, from[2]), ground(from[0], pz)]
        const corner = corners.find(candidate => candidate && joins(from, candidate) && joins(to, candidate))
        if (!corner) return
        cells.push(corner)
      } else if (!joins(from, to)) return
      cells.push(to)
    }
  }
  return cells
}
