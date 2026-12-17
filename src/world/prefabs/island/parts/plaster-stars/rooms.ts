import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { houseRoof } from '../toolkit/roofs'

/** Box in the white oven, set a meal in the corner and frame the coffered larch ceiling. */
export function parlor(p: PrefabBuilder) {
  p.box(-7, 0, -3, -2, 0, 4, B.LarchParquet)
  p.box(-2, 1, -3, -2, 6, 4, B.WoodPaneling)
  p.box(-2, 1, 1, -2, 4, 3, B.Air)
  p.box(-7, 1, -3, -3, 4, -3, B.WoodPaneling)
  p.box(-7, 1, -2, -7, 2, 4, B.WoodPaneling)
  p.box(-7, 1, 5, -3, 4, 5, B.WoodPaneling)
  p.box(-7, 5, -3, -2, 5, 4, B.LarchBoards)
  for (const z of [-2, 1, 4]) p.box(-7, 4, z, -3, 4, z, B.LarchHalf + 1)
  for (const x of [-7, -4]) for (const z of [-2, 1, 4]) p.cell(x, 5, z, B.WoodPaneling)
  for (const x of [-7, -4]) p.box(x, 4, -3, x, 4, 4, B.LarchHalf + 1)
  p.box(-6, 1, -2, -5, 1, -1, B.SlateAshlar)
  p.box(-6, 2, -2, -5, 3, -1, B.IvoryTile)
  p.box(-6, 4, -2, -5, 4, -1, B.LimestoneHalf)
  p.cell(-5, 2, -1, B.Furnace)
  p.box(-6, 1, 4, -4, 1, 4, B.UpholsteredBench)
  p.cell(-5, 1, 3, B.DiningTable)
  p.cell(-5, 2, 3, B.PlaceSetting)
  p.cell(-7, 3, 3, B.CopperLantern)
  p.workspot('stoke', -4, 1, [-5, -1], 1)
}

/** The Sulèr stays cart-wide past the living quarters and enters the hay barn at the same level. */
export function threshingBarn(p: PrefabBuilder, oriel: boolean) {
  const end = oriel ? -12 : -16, half = oriel ? 9 : 6
  p.box(-half, 0, end, half, 0, -5, B.LarchBoards)
  for (const side of [-1, 1]) {
    p.box(side * half, 1, end, side * half, 7, -5, B.LarchBoards)
    for (let z = end; z < -4; z += 3) {
      p.box(side * half, 1, z, side * half, 7, z, B.EbonyLog)
      p.box(side * half, 5, z + 1, side * half, 6, z + 1, B.LarchFence)
    }
    p.box(side * (half - 1), 1, end + 1, side * (half - 2), 2, -6, B.HayBale)
    p.box(side * (half - 1), 3, end + 1, side * (half - 1), 3, -8, B.HayBale)
  }
  p.box(-half, 1, end, half, 7, end, B.RedwoodBoards)
  p.box(-1, 3, end, 2, 5, end, B.LarchFence)
  p.box(-half, 6, -7, half, 6, -7, B.LarchLog)
  p.cell(3, 5, -7, B.HangingLantern)
  p.cell(-2, 1, end + 2, B.FreightCrate)
  p.cell(-2, 2, end + 2, B.CopperLantern)
  p.cell(-3, 1, end + 2, B.RopeCoil)
  const halfRun = (-4 - end) / 2
  p.place(houseRoof, [0, 8, end + halfRun], { halfWidth: oriel ? halfRun : half,
    halfLength: oriel ? half : halfRun, form: 'gable', covering: 'cedar', slope: .8 }, oriel ? 1 : 0)
  p.box(0, 0, end + 1, 4, 0, 7, B.LarchBoards)
  for (const x of [0, 4]) p.box(x, 0, end + 1, x, 0, 7, B.RedwoodBoards)
  p.cell(5, 1, 3, B.FreightCrate)
  p.cell(5, 2, 3, B.CeramicJug)
  p.box(-1, 6, -1, 6, 6, -1, B.LarchLog)
  p.cell(4, 5, -1, B.HangingLantern)
}
