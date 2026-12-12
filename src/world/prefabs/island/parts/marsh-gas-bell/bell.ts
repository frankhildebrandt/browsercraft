import { Block as B, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { domeCourse } from '../dome-roof'
import { WORKS, bellTop, eachColumn, inDisc, standards, type WorksStyle } from './plan'

/** Rise of the bell's flat crown. */
const CROWN = 3

/**
 * The gas bell: a riveted drum with a low crown, risen by as many rows of rivets as there is gas under it.
 * Short arms with rollers hold it between the standards. A manhole leads to a ring of boards above the water.
 */
export function bell(p: PrefabBuilder, style: WorksStyle) {
  const { bell: radius, walk } = WORKS
  const top = bellTop(style)
  eachColumn(radius, (x, z) => {
    const wall = !inDisc(radius - 1, x, z)
    if (wall) for (let y = 1; y <= top; y++) p.cell(x, y, z, y > walk && (y - 1) % 3 === 0 ? style.rivets : style.sheet)
    else if (!inDisc(3, x, z)) p.cell(x, walk, z, p.palette.wood)
    const [low, high] = domeCourse(radius + .5, CROWN, x, z)!
    p.box(x, top + 1 + low, z, x, top + 1 + high, z, style.sheet)
  })
  // The first bell was an upturned kettle with a stone on it, and the stone came along.
  p.cell(0, top + 1 + CROWN, 0, B.MossCobble)
  risePipe(p, top + CROWN)
  for (const [x, z] of standards) {
    const sx = Math.sign(x), sz = Math.sign(z)
    if (Math.abs(z) > Math.abs(x)) p.box(x, top, sz * radius, x, top, z - sz, style.rail)
    else p.box(sx * radius, top, z, x - sx, top, z, style.rail)
  }
  manhole(p, style)
  fillingPlace(p)
}

/** The pipe the gas rises in. Bog light collects in the sight glasses, and nothing else lights the bell from within. */
function risePipe(p: PrefabBuilder, top: number) {
  p.box(0, 0, 0, 0, top, 0, B.CopperGrille)
  for (let y = WORKS.walk + 1; y < top; y += 3) p.cell(0, y, 0, B.Witchglass)
}

/** A framed opening to the front with a plank bridge over the gap. */
function manhole(p: PrefabBuilder, { rivets }: WorksStyle) {
  const { bell: z, pool, walk } = WORKS
  p.box(-1, walk, z, 1, walk, pool, p.palette.wood)
  p.box(-1, walk + 1, z, 1, walk + 3, z, rivets)
  p.box(0, walk + 1, z, 0, walk + 2, z, B.Air)
}

/** Where lanterns are filled: a table with bottles, and the chest with the spare glass opposite the manhole. */
function fillingPlace(p: PrefabBuilder) {
  const y = WORKS.walk + 1
  p.treasure(0, y, -5, [{ id: Item.Glass, count: 6 }, { id: Item.CopperIngot, count: 3 }, { id: Item.TinIngot, count: 1 },
    { id: B.CopperLantern, count: 1 }, { id: p.palette.food.item, count: 4 }])
  p.cell(-4, y, -3, B.DiningTable)
  p.cell(-4, y + 1, -3, B.PotionBottles)
  p.cell(-5, y, -1, B.WickerStool)
  p.cell(-5, y, 1, B.FreightCrate)
}
