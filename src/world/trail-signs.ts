import { Block } from './block-ids'
import { trailKey, type TrailGround } from './graded-trail'
import type { Vec3 } from './grid'
import { TrailFixtures } from './trail-fixtures'

export interface TrailDirection {
  readonly name: string
  readonly dx: number
  readonly dz: number
  readonly distance: number
}

export const trailDirection = (name: string, [x, , z]: Vec3, next: Vec3, distance: number): TrailDirection =>
  ({ name, dx: next[0] - x, dz: next[2] - z, distance })

export class TrailSigns extends TrailFixtures {
  private readonly plates = new Map<number, { y: number; directions: readonly TrailDirection[] }>()

  atBlock([x, y, z]: Vec3) {
    const sign = this.plates.get(trailKey(x, z))
    if (sign?.y === y) return sign.directions
  }

  mark([x, y, z]: Vec3, directions: readonly TrailDirection[], ground: TrailGround) {
    for (let radius = 1; radius <= 4; radius++) {
      for (const [dx, dz] of [[radius, 0], [-radius, 0], [0, -radius], [0, radius]]) {
        const base = ground(x + dx, z + dz)
        if (!base || Math.abs(y - base[1]) > 3) continue
        this.post(base, y, directions)
        return true
      }
    }
  }

  post(base: Vec3, floor: number, directions: readonly TrailDirection[]) {
    const supports = Array<number>(1 + Math.max(0, floor - base[1])).fill(Block.LarchLog)
    this.add(base, [...supports, Block.TrailSign])
    this.plates.set(trailKey(base[0], base[2]), { y: base[1] + supports.length + 1, directions })
  }
}
