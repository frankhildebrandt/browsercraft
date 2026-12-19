import { Block as B, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { Side, turned } from '../../drawing/bearings'
import { sculpt } from '../../drawing/sculpt'
import { cogwheel, uprightWheel } from './movement'
import { CELLAR, CHAMBER, FLOOR, TERRACE, type Works } from './plan'

/** Row where the stairs leave the open ground. */
const STAIR_HEAD = TERRACE + 5
/** Plane of the upright wheels in front of the rear wall. */
const REAR = -6

/** A round vault with ribs under the terrace, open to the grating around the spindle. */
export function vault(p: PrefabBuilder, { ring }: Works) {
  const wall = CHAMBER + 1
  sculpt(p, [-wall, CELLAR, -wall], [wall, FLOOR - 1, wall], (x, y, z) => {
    const r = Math.hypot(x, z)
    if (y > 0) return r < 3.4 ? B.Air : undefined
    if (r > wall + .3) return
    if (y === CELLAR) return Math.round(r) === 4 ? ring : B.GraphiteClinker
    const rib = Math.abs(Math.cos(2 * Math.atan2(x, z))) < .2 && r > CHAMBER - 1 + (y < -1 ? .6 : 0)
    return rib ? B.LimestoneAshlar : r < CHAMBER + .3 ? B.Air : B.BasaltBricks
  })
}

/** Stairs sink from the open ground in front of the clock and pass below the terrace into the vault. */
export function descent(p: PrefabBuilder) {
  for (let drop = 0; STAIR_HEAD - drop >= CHAMBER - 1; drop++) {
    const z = STAIR_HEAD - drop, y = Math.max(CELLAR, -drop)
    p.box(-2, y, z, 2, Math.min(0, y + 4), z, B.BasaltBricks)
    p.box(-1, y, z, 1, y, z, y > CELLAR ? turned(p, B.LimestoneStairs, Side.front) : B.GraphiteClinker)
    p.box(-1, y + 1, z, 1, Math.min(0, y + 3), z, B.Air)
    if (drop === 5 || drop === 9) p.cell(0, y + 3, z, B.ElectricLamp)
  }
  for (const x of [-2, 2]) {
    p.box(x, 1, STAIR_HEAD, x, 2, STAIR_HEAD, B.LimestoneAshlar)
    p.cell(x, 3, STAIR_HEAD, B.CopperLantern)
  }
  p.access(0, STAIR_HEAD + 1)
}

/** Two meshing wheels turn in front of a lit wall and hand their motion to the flat wheels on the spindle. */
export function driveTrain(p: PrefabBuilder, { wheel, arm }: Works) {
  const brass = { rim: wheel, tooth: arm }, iron = { rim: arm, tooth: wheel }
  p.box(-6, CELLAR + 2, REAR - 2, 6, -1, REAR - 2, B.Glow)
  for (const [x, y, metals] of [[-4, -4, brass], [4, -3, iron]] as const) {
    uprightWheel(p, [x, y, REAR], 3, metals)
    p.box(x, y, REAR - 1, x, y, REAR + 1, B.EngineCasting)
  }
  cogwheel(p, [0, -1, 0], 2, brass)
  for (const side of [-1, 1]) {
    cogwheel(p, [side * 6, -1, side], 2, iron)
    p.box(side * 6, CELLAR + 1, side, side * 6, 0, side, B.EngineCasting)
    p.cell(side * 5, 0, side * -4, B.ElectricLamp)
    p.box(side * 3, -2, 6, side * 3, 0, 6, B.AnchorChain)
    p.box(side * 3, -4, 6, side * 3, -3, 6, B.BoilerShell)
  }
}

/** The keeper's desk with the leftovers of the last repair. */
export function desk(p: PrefabBuilder) {
  p.cell(6, CELLAR + 1, 4, B.ChartPlinth)
  p.cell(7, CELLAR + 1, 3, B.Binnacle)
  p.treasure(5, CELLAR + 1, 5, [
    { id: Item.StormRivet, count: 3 }, { id: B.BrassPanel, count: 6 }, { id: Item.CopperIngot, count: 5 }, { id: Item.Sunprism, count: 2 },
  ])
}
