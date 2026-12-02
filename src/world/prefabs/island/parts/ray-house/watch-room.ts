import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

/** The ray's narrow tail doubles as a boarding stair, with a split copper wreath over the landing. */
export function boardingPier(p: PrefabBuilder) {
  p.box(-2, 1, -14, 2, 1, -9, B.CedarBoards)
  for (let step = 0; step < 4; step++) {
    p.post(0, -step, -15 - step, B.TarredTimber)
    p.box(-1, 1 - step, -15 - step, 1, 1 - step, -15 - step, B.OakStairs + p.rotation)
  }
  for (const x of [-2, 2]) {
    const side = Math.sign(x)
    for (const z of [-14, -10]) {
      p.post(x, 1, z, B.TarredTimber)
      p.cell(x, 2, z, B.RopeCoil)
    }
    p.box(x, 2, -13, x, 2, -11, B.RidgeRope)
    p.box(x + side, 1, -12, x + side, 3, -12, B.TarredTimber)
    p.box(x + 2 * side, 3, -12, x + 2 * side, 5, -12, B.CopperPanel)
    p.box(x + side, 5, -12, x + side, 6, -12, B.BrassPanel)
    p.box(x, 6, -12, x, 7, -12, B.CopperPanel)
    p.cell(side, 7, -12, B.SaltLantern)
  }
}

/** Furnish two aisles around the stairwell, one for tide readings and one for the night watch. */
export function watchRoom(p: PrefabBuilder) {
  p.box(-5, 1, -9, 5, 1, 2, B.CedarParquet)
  for (const side of [-1, 1]) {
    const x = 5 * side
    p.box(x, 2, -9, x, 2, 2, B.TideMosaic)
    p.box(x, 3, -9, x, 5, 2, B.ClearBasaltWindow + (p.rotation + 1) % 2)
    p.box(x, 6, -9, x, 6, 2, B.CedarLog)
    for (const z of [-9, -5, -1, 2]) {
      p.box(x, 2, z, x, 6, z, B.TarredTimber)
      p.cell(x, 5, z, B.BrassPanel)
    }
    for (const z of [-9, 2]) {
      p.post(x, 1, z, B.TarredTimber)
      p.cell(4 * side, 5, z - 1, B.HangingLantern)
    }
  }
  for (const z of [-9, 2]) {
    p.box(-4, 2, z, 4, 2, z, B.OxidizedCopper)
    p.box(-4, 3, z, 4, 5, z, B.ClearBasaltWindow + p.rotation % 2)
    p.box(-5, 6, z, 5, 6, z, B.CedarLog)
    p.box(-2, 2, z, -2, 5, z, B.TarredTimber)
  }
  p.box(-1, 2, -9, 1, 5, -9, B.Air)
  p.box(2, 2, 2, 4, 5, 2, B.Air)
  p.box(-4, 2, -7, -4, 2, -4, B.DiningTable)
  p.cell(-4, 3, -7, B.PotionBottles)
  p.cell(-4, 3, -5, B.ChartPlinth)
  p.cell(-4, 3, -4, B.ScrollCase)
  p.cell(-3, 2, -6, B.WickerStool)
  p.workspot('watch', -3, -5, [-4, -5], 2)
  p.bed(4, 2, -7, 0)
  p.cell(4, 2, -8, B.Bookcase)
  p.cell(4, 3, -8, B.PaperLantern)
  p.cell(4, 2, -4, B.CeramicJug)
  p.box(-1, 2, -8, 1, 2, -7, B.BlueCarpet)
  p.cell(-3, 2, 0, B.UpholsteredBench)
  p.cell(-4, 2, 1, B.ChartPlinth)
  p.cell(-4, 3, 1, B.TelescopeTube + p.rotation % 2)
  for (const x of [-2, 2]) p.box(x, 2, -4, x, 2, 1, B.CopperFence)
}
