import { diningSet } from '../toolkit/furniture'
import { Block } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'
import { abbeyLancets } from '../abbey/glazing'
import type { BuildingPlan } from '../building/plan'

interface ReadingHall { opening: number; old: boolean; faded: boolean }

/** Open the storeys above the reading aisle and frame the balconies with timber ribs. */
export function readingHall(p: IslandPrefab, { w, l, floors, storey }: BuildingPlan, { opening, old, faded }: ReadingHall) {
  const first = -l + 4, last = l - 2
  const left = 3 - opening, right = 2
  const beam = old ? Block.EbonyBoards : Block.OakParquet
  const color = old ? Block.AmberAbbeyWindow : Block.TealAbbeyWindow
  for (let level = 1; level < floors; level++) {
    const y = level * storey
    p.box(left, y, first, right, y + storey - 1, last, Block.Air)
    for (const x of [left - 1, right + 1]) p.box(x, y + 1, first, x, y + 1, last, Block.IronFence)
    for (const z of [first - 1, last + 1]) p.box(left, y + 1, z, right, y + 1, z, Block.IronFence)
    p.place(abbeyLancets, [0, y + 1, l], { panes: [color, Block.VioletAbbeyWindow, color], height: storey - 1 })
  }

  for (const z of [first, 0, last]) {
    const ceiling = floors * storey - 1
    for (let x = left - 1; x <= right + 1; x++) {
      const y = ceiling - Math.max(0, Math.floor((Math.abs(x) - 1) / 2))
      p.box(x, y, z, x, ceiling, z, beam)
    }
    for (const x of [-w + 2, w - 2]) {
      p.cell(x, 1, z, Block.GraniteColumn)
      p.cell(x, 2, z, Block.PaperLantern)
    }
  }
  for (let z = first + 2; z <= last; z++) {
    if (!faded || z % 3 !== 0) p.cell(0, 1, z, Block.BlueCarpet)
  }
  for (const z of [0, last]) {
    p.place(diningSet, [1, 1, z], { finish: 'wicker' })
  }
}
