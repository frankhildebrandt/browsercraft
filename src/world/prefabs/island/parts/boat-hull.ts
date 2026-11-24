import { Block } from '../../../block-ids'
import { larch, woodVariant } from '../../../wood-species'
import type { PrefabBuilder } from '../prefab-builder'

const hullStairs = woodVariant(Block.OakStairs, larch)

/** Rest a tapered wooden hull on cradle beams inside a slipway. */
export function boatHull(p: PrefabBuilder, { length, wide }: { length: number; wide: boolean }) {
  const keel = Block.TarredTimber
  p.box(0, 1, -length, 0, 1, length, keel)
  for (const z of [-1, 1]) p.box(-2, 1, z, 2, 1, z, Block.LarchLog)
  for (let z = -length; z <= length; z++) {
    const end = Math.abs(z) === length
    const beam = end ? 0 : wide && Math.abs(z) < length - 1 ? 2 : 1
    p.box(-beam, 2, z, beam, 2, z, keel)
    if (end) {
      p.cell(0, 3, z, Block.KnotworkStone)
      continue
    }
    p.cell(-beam, 3, z, hullStairs + (p.rotation + 3) % 4)
    p.cell(beam, 3, z, hullStairs + (p.rotation + 1) % 4)
  }
  p.cell(-1, 1, length - 1, Block.RopeCoil)
}
