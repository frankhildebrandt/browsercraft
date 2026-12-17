import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { bookcase, counter, diningSet, partition } from '../toolkit/furniture'
import type { BuildingPlan, Interior } from './plan'

function homes(p: PrefabBuilder, plan: BuildingPlan, kind: Interior, upper: boolean) {
  const { w, l, storey, wall } = plan
  if (!upper) {
    if (kind === 'Gasthaus') p.workspot('stock', 0, 2 - l, [1 - w, 2 - l], 1)
    else p.workspot('sweep', 0, l - 1, [0, l - 2], 1)
  }
  if (kind !== 'Gasthaus' || upper) {
    for (const x of [1 - w, 2]) p.place(partition, [x, 1, -1], { width: w - 2, height: storey - 1, finish: wall })
    p.bed(2 - w, 1, 2 - l, 2)
    p.cell(-w + 1, 1, -l + 1, Block.Chest)
  }
  p.place(diningSet, [3 - w, 1, 2], { finish: kind === 'Gasthaus' ? 'padded' : 'wicker', paired: true })
  p.cell(3 - w, 2, 2, Block.CeramicJug)
  p.cell(-w + 1, 1, l - 2, Block.FreightCrate)
  p.cell(-w + 1, 2, l - 2, Block.PaperLantern)
  if (kind === 'Gasthaus' && !upper) {
    if (w >= 5) p.place(diningSet, [2, 1, 3], { finish: 'padded', paired: true })
    p.place(counter, [-w + 1, 1, -l + 2], { length: 4, finish: 'inn', object: 'jug' }, 1)
  }
}

function library(p: PrefabBuilder, { w, l }: BuildingPlan) {
  for (let z = -l + 1; z <= l - 2; z++) {
    if (Math.abs(z) % 4 === 0) continue
    p.place(bookcase, [-w + 1, 1, z], { width: 1, height: 2 })
  }
  p.box(-w + 2, 1, -l + 1, Math.min(2, w - 4), 2, -l + 1, Block.Bookcase)
  p.cell(-w + 1, 3, -l + 1, Block.PaperLantern)
  for (const z of [-2, 2]) p.place(diningSet, [-2, 1, z], { finish: 'padded', paired: w > 4 })
  for (let z = -l + 2; z < l - 1; z += 2) p.cell(1, 1, z, Block.BlueCarpet)
}

function freight(p: PrefabBuilder, { w, l, interior }: BuildingPlan) {
  for (let z = -l + 2; z < l - 1; z += 3) {
    p.box(-w + 1, 1, z, -w + 1, 2 + Number(z % 2 === 0), z, Block.FreightCrate)
    p.cell(-w + 2, 1, z + 1, Block.FreightCrate)
    if (interior !== 'Werkstatt') continue
    p.cell(-w + 3, 1, z, z % 2 === 0 ? Block.Bench : Block.Furnace)
  }
  p.cell(-w + 1, 1, -l + 1, Block.Chest)
  p.cell(-w + 2, 2, -l + 1, Block.CopperLantern)
  p.cell(-w + 2, 1, -l + 1, Block.FreightCrate)
}

function plantedHall(p: PrefabBuilder, { w, l, interior }: BuildingPlan) {
  for (let z = -l + 2; z < l - 1; z += 3) {
    const garden = interior === 'Pflanzenhaus'
    p.cell(-w + 2, 1, z, garden ? Block.StonePlanter : Block.WoodPaneling)
    p.cell(-w + 2, 2, z, garden ? p.palette.growth : Block.CeramicJug)
    p.cell(-2, 1, z, garden ? Block.ClayPlanter : Block.DiningTable)
    if (garden) p.cell(-2, 2, z, z % 2 ? Block.Moonbell : Block.BogFern)
    else p.cell(-3, 1, z, Block.WickerStool)
  }
  p.cell(-w + 1, 1, l - 1, Block.GraniteColumn)
  p.cell(-w + 1, 2, l - 1, Block.CopperLantern)
}

export function interior(p: PrefabBuilder, plan: BuildingPlan) {
  for (let level = 0; level < plan.floors; level++) {
    const at = level * plan.storey
    const { w, storey } = plan
    p.place((part, kind) => {
      for (const x of [-w + 1, w - 1]) {
        part.box(x, 1, 0, x, storey - 1, 0, plan.trim)
        part.cell(x, 1, 1, plan.trim)
        part.cell(x, 2, 1, Block.CopperLantern)
      }
      switch (kind) {
        case 'Wohnräume': case 'Gasthaus': return homes(part, plan, kind, level > 0)
        case 'Lesesaal': return library(part, plan)
        case 'Lager': case 'Werkstatt': return freight(part, plan)
        case 'Markthalle': case 'Pflanzenhaus': return plantedHall(part, plan)
      }
    }, [0, at, 0], plan.interior)
  }
}
