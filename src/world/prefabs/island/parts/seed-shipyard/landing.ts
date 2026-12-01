import { Block } from '../../../../block-ids'
import { mangrove, woodVariant } from '../../../../wood-species'
import type { PrefabBuilder } from '../../prefab-builder'

const stairs = woodVariant(Block.OakStairs, mangrove)

/** Step down from the seed room to a low boarding quay and continue below the water surface. */
export function tidalLanding(p: PrefabBuilder, { side }: { side: number }) {
  p.box(-5, 2, 1, 5, 2, 2, Block.MangroveBoards)
  for (const x of [-4, 4]) {
    p.post(x, 2, 2, Block.MangroveLog)
    p.cell(x, 3, 2, Block.RopeCoil)
  }
  p.cell(-side * 4, 3, 1, Block.ClayPlanter)
  p.cell(-side * 4, 4, 1, Block.BogFern)
  p.box(-side * 5, 3, 1, -side * 5, 3, 2, Block.RedwoodFence)
  p.box(-side * 5, 3, 2, -side * 5, 4, 2, Block.MangroveLog)
  p.cell(-side * 5, 5, 2, Block.CopperLantern)
  for (let step = 0; step < 5; step++) {
    p.box(-1, 2 - step, 3 + step, 1, 2 - step, 3 + step, stairs + (p.rotation + 2) % 4)
    for (const x of [-1, 1]) p.post(x, 1 - step, 3 + step, Block.MangroveLog)
  }
  p.box(side * 6, 2, 1, side * 6, 2, 2, stairs + (p.rotation + (side > 0 ? 1 : 3)) % 4)
  p.box(side * 7, 1, 1, side * 10, 1, 2, Block.MangroveBoards)
  p.post(side * 9, 0, 2, Block.MangroveLog)
  p.workspot('fish', side * 8, 2, [side * 8, 4], 2)
}

/** A moored growing bed with a free patch of mud and clearance for a full mangrove crown. */
export function nurseryBarge(p: PrefabBuilder, { side }: { side: number }) {
  for (let z = -5; z <= 5; z++) {
    const beam = Math.min(2, 5 - Math.abs(z))
    p.box(-beam, 0, z, beam, 0, z, Block.TarredTimber)
    if (!beam) {
      p.cell(0, 1, z, Block.MangroveLog)
      p.cell(0, 2, z, z < 0 ? Block.RopeCoil : Block.RootTotem)
      continue
    }
    for (const x of [-beam, beam]) {
      p.cell(x, 1, z, stairs + (p.rotation + (x < 0 ? 1 : 3)) % 4)
    }
  }
  p.box(-1, 1, -1, 1, 1, -1, Block.MangroveBoards)
  p.box(-1, 1, 1, 1, 1, 1, Block.MangroveBoards)
  p.box(0, 1, 2, 0, 1, 3, Block.Mud)
  p.cell(0, 2, 3, p.palette.food.block)
  p.cell(-side, 1, 2, Block.MangroveBoards)
  p.cell(-side * 2, 1, 2, Block.MangroveBoards)
  for (const x of [-1, 1]) {
    p.cell(x, 1, -2, Block.RootWicker)
    p.cell(x, 2, -2, x === side ? Block.BogFern : p.palette.food.block)
  }
  p.cell(0, 1, -3, Block.RopeCoil)
}
