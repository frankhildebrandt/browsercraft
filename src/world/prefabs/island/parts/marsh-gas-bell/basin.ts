import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { WORKS, eachColumn, inDisc, onOutline, type WorksStyle } from './plan'

/** Weeds on the basin's bed, one quarter of it. They grow under the open middle of the bell and in the gap around it. */
const weeds = [[2, 1], [1, 3], [1, 7], [5, 5], [7, 3]] as const
/** Panes of bog-light glass let into the walk's inner edge, again for one quarter. They light the gap round the bell. */
const panes = [[2, 8], [6, 6], [8, 2]] as const

/**
 * A round drum of mossy masonry holds two blocks of water. The bell dips into it, so the water seals the gas in
 * while the glow of the weeds still passes under the bell's edge. The drum is three blocks thick and carries the
 * walk, the rail and the standards of the guide frame.
 */
export function basin(p: PrefabBuilder, { rail }: WorksStyle) {
  const { pool, rim, walk } = WORKS
  eachColumn(rim, (x, z) => {
    p.post(x, -1, z, p.palette.stone)
    if (inDisc(pool, x, z)) {
      p.cell(x, -1, z, B.Peat)
      p.box(x, 0, z, x, 1, z, B.Water)
      return
    }
    const edge = onOutline(rim, x, z)
    p.box(x, 0, z, x, 1, z, p.palette.stone)
    p.cell(x, walk, z, edge ? B.Serpentine : p.palette.wood)
    if (edge) p.cell(x, walk + 1, z, rail)
  })
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    for (const [i, [x, z]] of weeds.entries()) p.cell(sx * x, 0, sz * z, i % 2 ? B.Starwort : B.Lanternweed)
    for (const [x, z] of panes) p.cell(sx * x, walk, sz * z, B.Witchglass)
  }
  p.workspot('water', -8, 1, [-7, 1], walk + 1)
}
