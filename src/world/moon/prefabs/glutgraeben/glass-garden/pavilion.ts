import { Block as B, Item } from '../../../../block-ids'
import { domeCourse } from '../../../../prefabs/island/parts/dome-roof'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { disc, hoop } from '../../drawing/disc'

export const FLOOR = 6
const EAVES = 5
const RISE = 4

/** A dark blossom turned upside down on eight stems shelters the kiln and leaves the light to the garden. */
export function pavilion(p: PrefabBuilder) {
  disc(p, FLOOR, 0, B.BasaltBricks)
  hoop(p, FLOOR - 2, 0, B.PolishedObsidian)
  for (const [x, z] of [[5, 2], [5, -2], [-5, 2], [-5, -2], [2, 5], [-2, 5], [2, -5], [-2, -5]]) {
    p.box(x, 1, z, x, EAVES, z, B.BasaltColumn)
    p.cell(x, EAVES - 1, z, B.HangingLantern)
  }
  for (let x = -FLOOR; x <= FLOOR; x++) for (let z = -FLOOR; z <= FLOOR; z++) petalRoof(p, x, z)
  hoop(p, 1, EAVES + RISE + 1, B.BoilerShell)
  p.box(0, EAVES, 0, 0, EAVES + RISE + 2, 0, B.BoilerShell)
  p.cell(0, EAVES + RISE + 3, 0, B.LitGlassworksFlue)
}

/** Scorched veins run down the axes and diagonals; the petals between them hang a tip over the edge. */
function petalRoof(p: PrefabBuilder, x: number, z: number) {
  const course = domeCourse(FLOOR, RISE, x, z)
  if (!course) return
  const near = Math.min(Math.abs(x), Math.abs(z)), far = Math.max(Math.abs(x), Math.abs(z))
  const vein = near === 0 || near === far
  const tip = far === FLOOR || near === far && far === FLOOR - 2
  p.box(x, EAVES + course[0] - Number(tip), z, x, EAVES + course[1], z, vein ? B.ScorchedKeystone : B.PolishedObsidian)
}

/** A beehive kiln with cracks of light between its bricks and the mouth towards the entrance. */
export function kiln(p: PrefabBuilder) {
  for (const [row, radius] of [2, 2, 2, 1, 1].entries()) disc(p, radius, row + 1, row === 3 ? B.ScorchedKeystone : B.SlagBrick)
  p.box(-1, 1, 2, 1, 3, 2, B.ScorchedKeystone)
  p.box(0, 1, 0, 0, 2, 0, B.Emberstone)
  p.box(0, 1, 1, 0, 2, 2, B.Air)
  p.cell(0, 1, 1, B.LitCoastLens)
  for (const [x, y, z] of [[2, 2, 1], [-2, 1, -1], [-2, 3, 0], [1, 1, -2], [0, 3, -2]]) p.cell(x, y, z, B.Emberstone)
}

/** The bench of the glassblower: pipes, bottles and a drop that never left the rod. */
export function workplace(p: PrefabBuilder, drop: number) {
  p.box(-4, 1, -1, -4, 1, 1, B.BasaltBricks)
  p.cell(-4, 2, 1, B.PotionBottles)
  p.box(-4, 2, -1, -4, 3, -1, B.IronFence)
  p.cell(-4, 4, -1, drop)
  p.cell(-3, 1, 2, B.WickerStool)
  p.treasure(4, 1, 0, [{ id: Item.Glass, count: 12 }, { id: B.SulfurGlass, count: 6 }, { id: B.Witchglass, count: 4 },
    { id: Item.Opal, count: 1 }])
  p.cell(4, 1, -1, B.FreightCrate)
}
