import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

/** Two flights turn around the drying room and meet the copper flue on the sleeping gallery. */
export function cascadeRooms(p: PrefabBuilder) {
  for (let i = 0; i < 4; i++) {
    const z = 3 - i, x = 4 - i
    p.box(5, 0, z, 6, i, z, B.LarchBoards)
    p.box(5, i + 1, z, 6, i + 1, z, B.BirchStairs + (p.rotation + 2) % 4)
    p.box(x, 4, -4, x, i + 4, -3, B.LarchBoards)
    p.box(x, i + 5, -4, x, i + 5, -3, B.BirchStairs + (p.rotation + 1) % 4)
  }
  p.box(5, 4, -4, 6, 4, -1, B.LarchParquet)
  p.box(5, 5, -1, 5, 5, -1, B.CopperFence)
  p.box(2, 4, -3, 4, 4, 2, B.LarchBoards)
  p.box(-5, 8, -4, 0, 8, 3, B.LarchParquet)
  for (const x of [-5, -1]) p.box(x, 1, -4, x, 7, -4, B.LarchLog)
  p.box(-5, 9, 3, 0, 9, 3, B.RidgeHandrail)
  p.box(0, 9, -1, 0, 9, 2, B.RidgeHandrail)
  for (const z of [-2, 1]) {
    p.bed(-4, 9, z, 3)
    p.cell(-5, 10, z, B.CopperLantern)
    p.bed(-5, 1, z, 3)
  }
  for (const z of [-3, 0, 2]) {
    p.box(-5, 9, z, -5, 11, z, B.LarchLog)
    p.box(-5, 12, z, -3, 12, z, B.LarchBoards)
    p.cell(-3, 11, z, B.LinenCurtain + p.rotation % 2)
  }
  p.box(-2, 1, -4, -2, 8, -4, B.CopperPanel)
  p.cell(-2, 9, -4, B.CopperGrille)
  p.cell(-2, 10, -4, B.GlacierDamper)
  p.cell(-2, 12, -4, B.FrozenArrivalBell)
  p.box(-3, 13, -5, -1, 13, -4, B.LarchBoards)
  for (const x of [-3, 1]) p.box(x, 4, 3, x, 8, 3, B.HempBridgeHanger)
  p.box(-3, 2, 3, 1, 2, 3, B.DryingNet + p.rotation % 2)
  p.box(-3, 3, 3, 1, 3, 3, B.LarchBoards)
  for (const x of [-3, 0]) {
    p.cell(x, 2, 3, (x === 0 ? B.OchreCurtain : B.LinenCurtain) + p.rotation % 2)
    p.cell(x, 3, 4, B.RopeCoil)
  }
  p.cell(-3, 1, 4, B.UpholsteredBench)
  p.cell(-2, 1, 4, B.RopeCoil)
  p.cell(1, 1, -4, B.LarchLog)
  p.cell(1, 2, -4, B.CopperLantern)
  p.cell(-2, 1, -3, B.Furnace)
  p.cell(3, 3, 1, B.HangingLantern)
  p.cell(2, 1, -2, B.FreightCrate)
  p.cell(2, 2, -2, B.RopeCoil)
  p.workspot('sweep', 2, 2, [1, 3], 1)
}
