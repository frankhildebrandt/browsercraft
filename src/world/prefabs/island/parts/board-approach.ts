import { Block, WOOD_ID_STRIDE } from '../../../block-ids'
import type { PrefabBuilder } from '../prefab-builder'

/** Extend a narrow timber walk from a deck to the first solid ground. */
export function boardApproach(p: PrefabBuilder, { start }: { start: number }) {
  const { palette: { beam, wood }, rotation } = p
  const stair = Block.OakStairs + Math.floor(wood / WOOD_ID_STRIDE) * WOOD_ID_STRIDE + (rotation + 2) % 4
  for (let step = 0; step <= 6; step++) {
    const z = start + step, y = -step
    if (p.ground(0, z) >= y) {
      p.access(0, z)
      return
    }
    p.post(0, y - 1, z, beam)
    p.cell(0, y, z, stair)
    p.box(0, y + 1, z, 0, y + 2, z, Block.Air)
  }
}
