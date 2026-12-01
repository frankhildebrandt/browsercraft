import { Block as B, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { counter } from '../toolkit/furniture'

/** A chest of wind under the keys feeds two small mirrored pipe towers in the organ case. */
export function organConsole(p: PrefabBuilder, { span, depth }: { span: number; depth: number }) {
  const z = depth - 2
  p.box(-4, 2, z, 4, 2, z + 1, B.WoodPaneling)
  p.box(-4, 3, z + 1, 4, 3, z + 1, B.StormCopper)
  for (let x = -4; x <= 4; x++) {
    const height = 1 + Math.abs(Math.abs(x) - 1)
    p.box(x, 4, z + 1, x, 3 + height, z + 1, B.OrganFlue)
    if (x % 2) p.cell(x, 3, z, B.GraphiteHalf)
  }
  for (const [x, key] of [[-2, B.OrganBassKey], [0, B.OrganThirdKey], [2, B.OrganFifthKey]]) {
    p.cell(x, 3, z, key)
    p.cell(x, 2, z - 1, B.BirchHalf)
  }
  for (const side of [-1, 1]) {
    p.cell(side * 4, 3, z, B.CopperLantern)
    p.box(side * 4, 2, -1, side * 4, 2, 1, B.UpholsteredBench)
  }
  p.place(counter, [-span + 1, 2, -depth + 1], { length: 3, finish: 'forge', object: 'jug' })
  p.cell(-span + 1, 3, -depth + 1, B.OrganFlue)
  p.treasure(-span + 4, 2, -depth + 1, [{ id: Item.StormRivet, count: 6 }, { id: Item.TinIngot, count: 2 }])
  p.workspot('stock', -span + 4, -depth + 2, [-span + 4, -depth + 1], 2)
  p.bed(span - 2, 2, -depth + 2, 0)
  p.cell(span - 1, 2, -depth + 1, B.Bookcase)
  p.cell(span - 1, 3, -depth + 1, B.PaperLantern)
}
