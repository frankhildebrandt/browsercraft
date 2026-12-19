import { Block as B } from '../../../../block-ids'
import type { IslandPrefab } from '../../../../prefabs/island/island-prefab'
import { column, eachColumn } from '../../drawing/sculpt'

const OUTER = 5.5
const INNER = 4.4

/** A snow house of cut blocks. An ochre tarpaulin covers the side where the wall once gave way. */
export function igloo(p: IslandPrefab) {
  eachColumn(5, (x, z) => column(p, x, z, 0, 6, y => {
    const reach = Math.hypot(x, y, z)
    if (reach > OUTER) return
    if (y === 0) return B.CanvasLinen
    if (reach <= INNER) return B.Air
    if (x > 0 && z < 2 - y / 2) return B.CanvasOchre
    return y === 2 || p.roll(y, x, z) < .12 ? B.Rimeglass : B.Snow
  }))
  tunnel(p)
}

/** The low entrance tunnel with a collar of ice and a lantern on it. */
function tunnel(p: IslandPrefab) {
  p.box(-1, 1, 4, 1, 3, 6, B.Snow)
  p.box(-1, 1, 6, 1, 3, 6, B.Rimeglass)
  p.cell(0, 4, 6, B.QuartzLantern)
  p.box(0, 0, 3, 0, 0, 6, B.CanvasLinen)
  p.box(0, 1, 3, 0, 2, 6, B.Air)
}
