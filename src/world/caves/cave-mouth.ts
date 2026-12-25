import { architectureDirections } from '../../blocks/geometry'
import { Block } from '../block-ids'
import { trailKey } from '../graded-trail'
import { HEIGHT, type Vec3 } from '../grid'
import { hashAt } from '../noise'
import type { VoxelBrush } from 'slop3.js/voxel/brush'

export interface CaveEntrance {
  readonly name: string
  readonly approach: Vec3
  readonly opening: Vec3
  readonly kind: 'cave' | 'gorge' | 'rift' | 'blue-hole'
}

export interface MouthGround {
  surface(x: number, z: number): number
  dry(x: number, z: number): number
  blocked(x: number, z: number): boolean
}

interface Cut { readonly x: number; readonly z: number; readonly floor: number; readonly ceiling?: number; readonly stair?: number }

/** Grade an open cleft into a low rock portal, keeping stairs and headroom along its centre. */
export class CaveMouth {
  readonly cuts = new Map<number, Cut>()
  readonly entrance: CaveEntrance
  readonly interior: Vec3

  private constructor(approach: Vec3, name: string, kind: CaveEntrance['kind'], readonly direction: number,
    size: number, seed: number, ground: MouthGround) {
    const [x, y, z] = approach
    const [dx, dz] = architectureDirections[direction]
    const bed = (step: number) => y - Math.floor(step / 2)
    const handedness = hashAt(x, 901, z, seed) > .5 ? 1 : -1
    const curve = (step: number) => kind === 'gorge' ?
      Math.round(Math.sin(Math.min(1, step / size) * 4.2) * 3) * handedness : 0
    const at = (step: number, y: number, side = curve(step)): Vec3 =>
      [x + dx * step - dz * side, y, z + dz * step + dx * side]
    this.entrance = { name, approach, kind, opening: at(5, bed(5)) }
    this.interior = at(size + 3, bed(size + 3) + 2)
    for (let step = 1; step <= size + 4; step++) {
      const open = step <= size
      const taper = Math.min(step, size - step + 2)
      const half = open ? Math.min(kind === 'gorge' ? 3 + Math.floor(3 * Math.sin(step / size * Math.PI)) : 2, Math.max(1, taper)) : 1
      for (let side = -half; side <= half; side++) {
        if (Math.abs(side) > 1 && hashAt(step, side, size, seed) < .26) continue
        const [px, , pz] = at(step, 0, side + curve(step))
        const floor = open ? bed(step) + Math.max(0, Math.abs(side) - 1) : bed(step)
        const surface = ground.surface(px, pz)
        const head = open ? undefined : floor + 4
        if (ground.blocked(px, pz) || surface < floor || floor <= ground.dry(px, pz) ||
          (head !== undefined && surface < head + 2)) {
          if (Math.abs(side) <= 1) {
            this.cuts.clear()
            return
          }
          continue
        }
        const stair = side === 0 && step % 2 === 0 ? Block.StoneStairs + (direction + 2) % 4 : undefined
        this.cuts.set(trailKey(px, pz), { x: px, z: pz, floor, ceiling: head, stair })
      }
    }
  }

  static survey(approach: Vec3, name: string, kind: CaveEntrance['kind'], direction: number, seed: number, ground: MouthGround) {
    const size = kind === 'gorge' ? 22 : 14
    const mouth = new CaveMouth(approach, name, kind, direction, size, seed, ground)
    if (mouth.cuts.size) return mouth
  }

  surface(x: number, z: number) {
    const cut = this.cuts.get(trailKey(x, z))
    if (cut && cut.ceiling === undefined) return cut.floor
  }

  stamp(brush: VoxelBrush, rock: number) {
    for (const { x, z, floor, ceiling, stair } of this.cuts.values()) {
      brush.write(x, floor, z, rock)
      brush.fill([x, floor + 1, z], [x, ceiling ?? HEIGHT - 1, z], Block.Air)
      if (stair !== undefined) brush.write(x, floor + 1, z, stair)
    }
  }
}
