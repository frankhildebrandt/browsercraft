import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

/** Separate the families' harvests with low dividers and hang each seal above its empty plinth. */
export function threshingFloor(p: PrefabBuilder, half: number, length: number, fork: boolean) {
  for (const side of [-1, 1]) {
    const x = side * 3
    p.box(side * 1, 6, -length + 1, side * 1, 7, -length + 2, B.WoodPaneling)
    p.box(side * (half - 1), 6, -length + 1, side * (half - 1), 7, -1, B.HayBale)
    p.box(side * (half - 2), 6, -length + 1, side * (half - 2), 6, -length + 2, B.HayBale)
    p.box(x, 9, -length, x, 9, -length + 3, B.LarchLog)
    p.cell(x, 8, -length + 3, side < 0 ? B.ForkTally : B.ArchTally)
    p.cell(x, 6, -length + 3, B.WoodPaneling)
    p.cell(x, 8, -length + 1, B.HangingLantern)
    p.cell(x, 8, -length + 2, B.LarchLog)
    p.cell(side * (half - 1), 6, 2, B.DiningTable)
    p.cell(side * (half - 1), 7, 2, side > 0 ? B.MarketScale : B.RopeCoil)
  }
  p.treasure(-3, 6, length - 1, [{ id: fork ? B.ForkSheaf : B.ArchSheaf, count: 1 }])
  p.cell(3, 6, length - 1, B.FreightCrate)
  p.cell(3, 7, length - 1, B.CeramicJug)
  p.workspot('hammer', 1, 2, [half - 1, 2], 6)
}
