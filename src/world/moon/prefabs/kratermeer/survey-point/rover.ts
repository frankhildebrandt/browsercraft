import { Block as B } from '../../../../block-ids'
import { onOutline } from '../../../../prefabs/island/parts/glass-bud/plan'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { Side, turned } from '../../drawing/bearings'
import { eachInDisc } from '../../drawing/disc'

/** Radius of the wheels and of the dish. */
const ROUND = 2
const AXLE = 4
/** Outer sides of the vehicle, where the wheels run. */
const tracks = [-5, -1] as const
const MIDDLE = -3

/** An open rover on four tall wheels, with two seats, lamps and a dish; its tracks lead in from the left. */
export function rover(p: PrefabBuilder) {
  for (const z of tracks) {
    for (let x = -AXLE - 5; x <= AXLE; x++) p.cell(x, p.ground(x, z), z, x % 3 ? B.GraveShale : B.Basalt)
    for (const x of [-AXLE, AXLE]) wheel(p, x, z)
  }
  p.box(-AXLE - 1, ROUND, MIDDLE - 1, AXLE + 1, ROUND, MIDDLE + 1, B.TinPlate)
  p.box(AXLE, ROUND + 1, MIDDLE - 1, AXLE, ROUND + 1, MIDDLE + 1, B.FunnelPlate)
  for (const z of [MIDDLE - 1, MIDDLE + 1]) {
    p.cell(AXLE + 2, ROUND, z, B.LitCryptLantern)
    p.cell(0, ROUND + 1, z, turned(p, B.WickerChair, Side.left))
  }
  p.cell(2, ROUND + 1, MIDDLE, B.Binnacle)
  p.box(-AXLE, ROUND + 1, MIDDLE, -AXLE, ROUND + 3, MIDDLE, B.IronFence)
  p.place(dish, [-AXLE, ROUND + 5, MIDDLE], undefined, NORTHWARD[p.rotation])
}

/** A round tyre pressed one block deep into the dust, with a bright hub. */
function wheel(p: PrefabBuilder, x: number, z: number) {
  eachInDisc(ROUND, (dx, dy) => {
    p.cell(x + dx, ROUND + dy, z, onOutline(ROUND, dx, dy) ? B.HullPlate : dx || dy ? B.IronCasement : B.FunnelPlate)
  })
}

/** Quarter turns that bring a part back into world axes, by the rotation of its site. */
const NORTHWARD = [0, 3, 2, 1] as const

/** A shallow dish with its feed in front; drawn in world axes, because the Earth stands in the north on every moon. */
function dish(p: PrefabBuilder) {
  eachInDisc(ROUND, (dx, dy) => p.box(dx, dy, onOutline(ROUND, dx, dy) ? -1 : 0, dx, dy, 0, B.WhiteStrake))
  p.cell(0, 0, -1, B.IronFence)
  p.cell(0, 0, -2, B.FrostBeacon)
}
