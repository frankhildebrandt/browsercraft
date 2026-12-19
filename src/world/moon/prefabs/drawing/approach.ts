import { Block } from '../../../block-ids'
import type { PrefabBuilder } from '../../../prefabs/island/prefab-builder'
import { Side, turned } from './bearings'

interface Approach {
  /** First row in front of the threshold and the height of the threshold's floor. */
  readonly from: number
  readonly level: number
  readonly paving: number
  readonly stairs: number
  readonly footing: number
  /** Columns on each side of the middle; one unless stated. */
  readonly half?: number
}
const LONGEST = 24

/** Climb over or step down to the relief in front of a threshold, one stair per row, until the path meets the ground. */
export function approach(p: PrefabBuilder, { from, level, paving, stairs, footing, half = 1 }: Approach) {
  for (let z = from; z < from + LONGEST; z++) {
    const ground = p.ground(0, z)
    const rising = ground > level, falling = ground < level
    const next = level + Number(rising) - Number(falling)
    const tread = Math.max(level, next)
    for (let x = -half; x <= half; x++) {
      p.post(x, tread - 1, z, footing)
      p.cell(x, tread, z, rising || falling ? turned(p, stairs, rising ? Side.front : Side.back) : paving)
      p.box(x, tread + 1, z, x, Math.max(tread + 3, p.ground(x, z)), z, Block.Air)
    }
    if (ground === level) return p.access(0, z)
    level = next
  }
}
