import { Block as B } from '../../../../block-ids'
import type { IslandPrefab } from '../../../../prefabs/island/island-prefab'
import { pane } from '../../drawing/bearings'
import { sculpt } from '../../drawing/sculpt'
import { parachute } from './parachute'

/** Height of the hull's axis, the rear face with the heat shield and the front face with the hatch. */
const AXIS = 2
const SHIELD = -5
const HATCH = 5
const WIDEST = 5

/** Radius of the hull along the capsule: a blunt shield, a cone narrowing towards the visitors and a collar for the hatch. */
function hullAt(z: number) {
  if (z === SHIELD) return 4.4
  if (z === SHIELD + 1) return 5.2
  return z < HATCH ? 4.8 - (z - SHIELD - 2) * .29 : 2.3
}

/** Paint of the hull, with a bright collar round the dark hatch. Behind the charred shield the fire licked over the white plates. */
function skinAt(p: IslandPrefab, x: number, y: number, z: number) {
  if (z === HATCH) return Math.hypot(x, y - AXIS) > 1.5 ? B.FunnelPlate : B.BoilerShell
  const charred = z < -3 ? 1 : z === -3 ? .7 : z === -2 ? .25 : 0
  return p.roll(y, x, z) < charred ? B.BoilerShell : B.WhiteStrake
}

/** A pressure capsule that came down hard and lies sunk into the snow, with its parachute spread beside it. */
export function capsule(p: IslandPrefab) {
  parachute(p)
  sculpt(p, [-WIDEST, AXIS - WIDEST, SHIELD], [WIDEST, AXIS + WIDEST, HATCH], (x, y, z) => {
    const reach = Math.hypot(x, y - AXIS), hull = hullAt(z)
    if (reach > hull) return
    if (z < -3 || z === HATCH || reach > hull - 1) return skinAt(p, x, y, z)
    return y < 1 ? B.TinPlate : B.Air
  })
  for (const side of [-1, 1]) for (const z of [-2, 1]) p.cell(side * Math.floor(hullAt(z)), 2, z, pane(p, B.Porthole, true))
  p.box(0, 0, HATCH, 0, 0, HATCH + 1, B.TinPlate)
  p.box(0, 1, HATCH, 0, 2, HATCH, B.Air)
  p.cell(0, 4, HATCH, B.Glow)
}
