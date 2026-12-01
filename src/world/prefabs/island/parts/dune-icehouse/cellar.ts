import { Block as B, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { stairFlight, table } from '../toolkit'

/** Descend between stack racks to the reloadable lens and its four clay molds. */
export function iceCellar(p: PrefabBuilder, { door }: { door: number }) {
  p.box(-2, -3, 2, 2, 0, door, B.SandstoneAshlar)
  p.box(-1, 0, 2, 1, 0, door, B.TravertineTile)
  p.place(stairFlight, [1, -3, -1], { width: 3, rise: 3, finish: 'desert' }, 2)
  for (const side of [-1, 1]) {
    p.box(side * 2, 1, 2, side * 2, 1, door - 2, B.CopperFence)
    p.cell(side * 2, -2, -2, B.BlueCeramic)
    p.cell(side * 2, -1, -2, B.QuartzLantern)
    p.box(side * 3, -2, -7, side * 4, -2, -5, B.AcaciaBoards)
    p.box(side * 3, -1, -7, side * 4, -1, -6, B.Ice)
    p.cell(side * 4, 0, -7, B.Rimeglass)
    p.cell(side * 4, -1, -5, B.RopeCoil)
  }
  p.box(-2, -3, -8, 2, -3, -4, B.BlueCeramic)
  p.cell(0, -2, -6, B.DockBrass)
  p.cell(0, -1, -6, B.RimeLens)
  for (const [x, z] of [[-1, -6], [1, -6], [0, -7], [0, -5]]) p.cell(x, -2, z, B.FilledIceMold)
  p.place(table, [-2, -2, -9], { kind: 'work' })
  p.cell(-2, -1, -9, B.CeramicJug)
  p.treasure(1, -2, -9, [{ id: B.FilledIceMold, count: 4 }, { id: Item.StonePick, count: 1 }])
  p.cell(0, -2, -9, B.QuartzLantern)
}
