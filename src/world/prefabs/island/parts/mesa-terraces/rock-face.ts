import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

interface RockFace {
  width: number
  rear: number
  front: number
  height: number
  worn: boolean
  sample: (x: number) => number
}

/** Lay the veins of the cliff and set back the upper courses to form an overhang. */
export function rockFace(p: PrefabBuilder, { width, rear, front, height, worn, sample }: RockFace) {
  p.box(-width, 0, rear - 1, width, 3, front - 1, Block.Sandstone)
  for (let x = -width; x <= width; x++) {
    const roll = sample(Math.floor(x / 3))
    const edge = Math.max(0, Math.abs(x) - width + 2)
    const cap = 6 + Math.floor(roll * (height - 5)) - edge
    const lip = roll > .55 ? front + 1 : front
    p.box(x, 4, rear - 1, x, 4, lip, Block.AmberClay)
    p.box(x, 5, rear, x, Math.max(5, cap), front - 1, Block.Sandstone)
    if (cap >= 6) p.box(x, 6, rear, x, 6, front - 1, Block.RedClay)
    if (cap >= 7) p.box(x, 7, rear, x, cap, front - 2, Block.Sandstone)
    if (cap >= 7) p.box(x, cap, rear, x, cap, front - 2, worn ? Block.Ruststone : Block.Terracotta)
  }
}
