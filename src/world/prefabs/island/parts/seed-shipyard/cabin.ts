import mangroveSeed from '../../../../../blocks/definitions/trees/mangrove'
import { Block } from '../../../../block-ids'
import { regionalBlockIds } from '../../../../regional-block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { diningSet } from '../toolkit/furniture'

/** Enclose the raised seed room with glazed walls, two sleeping berths and a sorting bench. */
export function seedCabin(p: PrefabBuilder, { length }: { length: number }) {
  const lattice = regionalBlockIds.mangroven
  p.box(-5, 0, -length, 5, 0, length, Block.MangroveBoards)
  p.box(-3, 0, -length + 1, 3, 0, length, Block.MangroveParquet)
  for (const x of [-4, 4]) {
    p.box(x, 1, -length, x, 1, length, lattice)
    p.box(x, 2, -length, x, 4, length, Block.RootGreenGlass + (p.rotation + 1) % 2)
    p.box(x, 5, -length, x, 5, length, Block.MangroveBoards)
    for (const z of [-length, 0, length]) p.box(x, 1, z, x, 5, z, Block.MangroveLog)
    p.box(x + Math.sign(x), 1, -3, x + Math.sign(x), 1, -1, Block.RootWicker)
    for (const z of [-3, -1]) p.cell(x + Math.sign(x), 2, z, Block.BogFern)
  }
  for (const z of [-length, length]) {
    p.box(-3, 1, z, 3, 4, z, lattice)
    for (const x of [-2, 2]) p.box(x - 1, 2, z, x + 1, 3, z, Block.RootAmberGlass + p.rotation % 2)
    p.box(-4, 5, z, 4, 5, z, Block.MangroveLog)
  }
  p.box(-1, 1, length, 1, 4, length, Block.Air)
  p.box(-1, 2, -length, 1, 4, -length, Block.RootGreenGlass + p.rotation % 2)
  for (const x of [-2, 2]) p.box(x, 1, length, x, 4, length, Block.MangroveLog)

  p.cell(0, 4, length, Block.HangingLantern)

  for (const x of [-3, 3]) {
    p.bed(x, 1, -length + 3, 2)
    p.cell(x, 1, -length + 4, Block.WickerStool)
    p.box(x, 3, -length + 1, x, 3, -length + 3, Block.BirchHalf + 1)
    p.cell(x, 4, -length + 1, Block.PaperLantern)
  }
  p.box(-1, 1, -length + 1, 1, 1, -length + 1, Block.Bench)
  p.cell(-1, 2, -length + 1, Block.PotionBottles)
  p.cell(1, 2, -length + 1, Block.CeramicJug)
  p.treasure(2, 1, -length + 1, [{ id: mangroveSeed.id, count: 4 }, { id: Block.MangroveBoards, count: 6 }])
  p.workspot('hammer', 0, -length + 2, [0, -length + 1], 1)

  p.place(diningSet, [-2, 1, 2], { finish: 'wicker' }, 1)
  p.cell(-2, 2, 2, Block.PlaceSetting)
  p.box(3, 1, 1, 3, 1, 3, Block.Mud)
  for (const z of [1, 2, 3]) p.cell(3, 2, z, p.palette.food.block)
  p.workspot('harvest', 2, 2, [3, 2], 1)
}
