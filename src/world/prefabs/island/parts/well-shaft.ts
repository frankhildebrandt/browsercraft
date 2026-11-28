import { Block } from '../../../block-ids'
import type { PrefabBuilder } from '../prefab-builder'

interface WellShaft { width: number; depth: number; stone: number; rim: number; rounded: boolean }

/** Line the shaft beneath the walking surface and provide a ladder up to the coping. */
export function wellShaft(p: PrefabBuilder, { width, depth, stone, rim, rounded }: WellShaft) {
  const inner = (width - 1) / 2, outer = inner + 1
  p.box(-outer, -depth - 1, -outer, outer, 0, outer, stone)
  p.box(-inner, -depth, -inner, inner, 0, inner, Block.Air)
  p.box(-inner, -depth, -inner, inner, -depth, inner, Block.Water)
  for (let x = -outer; x <= outer; x++) for (let z = -outer; z <= outer; z++) {
    const corner = Math.abs(x) === outer && Math.abs(z) === outer
    if (Math.max(Math.abs(x), Math.abs(z)) === outer && !(corner && rounded)) p.cell(x, 1, z, rim)
  }
  p.box(0, 1 - depth, -inner, 0, 1, -inner, Block.OakLadder + (p.rotation + 2) % 4)
  p.workspot('water', 0, outer + 1, [0, 0], 1)
}
