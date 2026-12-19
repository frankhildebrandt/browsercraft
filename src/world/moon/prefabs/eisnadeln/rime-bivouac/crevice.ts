import { Block as B } from '../../../../block-ids'
import type { IslandPrefab } from '../../../../prefabs/island/island-prefab'
import { column, eachColumn } from '../../drawing/sculpt'

const FOOT = 6
/** Neighbouring blades of ice as [x, z, height]; the tallest holds the room. */
const blades = [[0, -.5, 19], [-4, -4, 12], [4.5, -3, 8]] as const
const LINING = 3
const REACH = 8

/** Height of the ice over a column. */
function iceAt(p: IslandPrefab, x: number, z: number) {
  return Math.max(0, ...blades.map(([cx, cz, height]) => {
    const foot = height / 19 * 2.6 + FOOT - 2.6, inward = Math.max(0, 1 - Math.hypot(x - cx, z - cz) / foot)
    return inward && Math.round(height * inward ** .8 + p.roll(2, x, z))
  }))
}

/** A room scraped out of a cluster of ice needles and lined with canvas, entered through a tall crack. */
export function crevice(p: IslandPrefab) {
  eachColumn(REACH, (x, z) => {
    const top = iceAt(p, x, z)
    if (top > 0) column(p, x, z, 1, top, y => y > 14 ? B.Snow : p.roll(y, x, z) < .18 ? B.Ice : B.Rimeglass)
  })
  eachColumn(LINING, (x, z) => {
    if (Math.max(Math.abs(x), Math.abs(z)) === LINING) return p.box(x, 1, z, x, 3, z, B.CanvasLinen)
    p.cell(x, 0, z, B.CanvasLinen)
    p.box(x, 1, z, x, Math.abs(x) + Math.abs(z) > 2 ? 3 : 4, z, B.Air)
  })
  veins(p)
  entrance(p)
}

/** Light from the room breaks through the three closed sides in wandering veins, so that the needle glows from afar. */
function veins(p: IslandPrefab) {
  for (const [side, [ux, uz]] of [[-1, 0], [1, 0], [0, -1]].entries()) for (let y = 1; y <= 11; y++) {
    const aside = Math.round(Math.sin(y * .8 + side * 2))
    let along = REACH
    while (along > LINING && iceAt(p, ux * along + uz * aside, uz * along + ux * aside) < y) along--
    p.cell(ux * along + uz * aside, y, uz * along + ux * aside, B.Glow)
  }
}

/** The crack in the front, hung with canvas and lit by lanterns up to its end. */
function entrance(p: IslandPrefab) {
  p.box(-1, 1, 5, 1, 4, 8, B.Air)
  p.box(-2, 1, 7, 2, 4, 8, B.Air)
  for (const x of [-1, 1]) p.box(x, 1, 4, x, 4, 4, B.CanvasOchre)
  p.box(0, 1, 3, 0, 9, 8, B.Air)
  p.box(-1, 5, 4, 1, 5, 5, B.CanvasOchre)
  p.box(0, 3, 4, 0, 4, 4, B.CanvasOchre)
  p.box(0, 6, 3, 0, 8, 3, B.Glow)
  p.box(0, 0, 3, 0, 0, 7, B.CanvasLinen)
}
