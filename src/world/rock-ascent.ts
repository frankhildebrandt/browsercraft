import { architectureDirections } from '../blocks/geometry'
import { trailKey, type TrailGround } from './graded-trail'
import type { Vec3 } from './grid'
import { trailDistance } from './trail-engineering'
import { TrailFrontier } from './trail-frontier'

interface CutStop {
  readonly at: Vec3
  readonly previous?: CutStop
  readonly cost: number
  readonly priority: number
}

const key = ([x, y, z]: Vec3) => trailKey(x, z) + y * 2 ** 32
const grade = (at: Vec3, end: Vec3) => Math.max(trailDistance(at, end), Math.abs(at[1] - end[1]))

/** Look for a stepped switchback inside a rock flank while keeping its elevation above water. */
export function findRockAscent(start: Vec3, end: Vec3, ground: TrailGround,
  water: (x: number, z: number) => number) {
  const direct = trailDistance(start, end), gain = end[1] - start[1]
  if (direct < 4 || direct > 260 || gain < 4 || gain > 165) return
  const open = new TrailFrontier<CutStop>()
  const best = new Map<number, number>([[key(start), 0]])
  open.push({ at: start, cost: 0, priority: grade(start, end) })
  for (let attempt = 0; attempt < 8500; attempt++) {
    const stop = open.pop()
    if (!stop) return
    const [x, y, z] = stop.at
    if (best.get(key(stop.at)) !== stop.cost) continue
    if (x === end[0] && z === end[2] && y === end[1]) {
      const columns = new Set<number>(), path: Vec3[] = []
      for (let cursor: CutStop | undefined = stop; cursor; cursor = cursor.previous) {
        const [x, , z] = cursor.at, address = trailKey(x, z)
        if (columns.has(address)) return
        columns.add(address)
        path.push(cursor.at)
      }
      return path.reverse()
    }
    for (const [dx, dz] of architectureDirections) {
      const nx = x + dx, nz = z + dz
      if ((nx === start[0] && nz === start[2]) || (nx === stop.previous?.at[0] && nz === stop.previous.at[2])) continue
      const native = ground(nx, nz)
      if (!native || trailDistance(start, native) + trailDistance(native, end) > direct + Math.max(38, gain)) continue
      const aimingAtExit = nx === end[0] && nz === end[2]
      for (const step of [1, 0, -1]) {
        const height = y + step, cover = native[1] - height
        if (cover < 0 || cover > 30 || height <= water(nx, nz) ||
          (aimingAtExit && height !== end[1]) || (atTurn(stop, dx, dz) && step)) continue
        const at: Vec3 = [nx, height, nz]
        const cost = stop.cost + 1 + cover * .075 + (step < 0 ? 1.5 : 0)
        const address = key(at)
        if (cost >= (best.get(address) ?? Infinity)) continue
        best.set(address, cost)
        open.push({ at, cost, priority: cost + grade(at, end) * 1.52, previous: stop })
      }
    }
  }
}

function atTurn({ at, previous }: CutStop, dx: number, dz: number) {
  return previous && (at[0] - previous.at[0] !== dx || at[2] - previous.at[2] !== dz)
}
