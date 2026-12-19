import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { Side, turned } from '../../drawing/bearings'
import { CHAMBER_FLOOR } from './chamber'
import { STAGE, ivory } from './plan'

const MOUTH = -Math.ceil(STAGE)
const FLIGHT = 5
const LANDING = -FLIGHT
/** The second flight runs back under the terraces, four blocks beside the first. */
const RETURN = 4

/** Two flights folded under the terraces: from the back of the stage down to the hidden chamber. */
export function descent(p: PrefabBuilder, stone: number) {
  const turn = MOUTH - FLIGHT
  p.box(-2, CHAMBER_FLOOR, turn - 3, RETURN + 2, -1, MOUTH, stone)
  for (let step = 0; step < FLIGHT; step++) {
    tread(p, 0, -step, MOUTH - step, Side.front)
    tread(p, RETURN, LANDING - step, turn + 1 + step, Side.back)
  }
  p.box(-1, LANDING + 1, turn - 2, RETURN + 1, -1, turn, B.Air)
  p.box(-1, LANDING, turn - 2, RETURN + 1, LANDING, turn, B.SlateMosaic)
  p.cell(2, LANDING + 2, turn - 3, B.FrostBeacon)
  portal(p)
}

/** One row of a flight three blocks wide with headroom for a tall visitor. */
function tread(p: PrefabBuilder, x: number, y: number, z: number, rises: typeof Side.front | typeof Side.back) {
  p.box(x - 1, y + 1, z, x + 1, y + 3, z, B.Air)
  p.box(x - 1, y, z, x + 1, y, z, turned(p, B.MarbleStairs, rises))
}

/** An ivory frame marks the mouth of the stairs opposite the entrance. */
function portal(p: PrefabBuilder) {
  for (const x of [-2, 2]) p.box(x, 1, MOUTH - 1, x, 4, MOUTH - 1, ivory)
  p.box(-1, 4, MOUTH - 1, 1, 5, MOUTH - 1, ivory)
  p.cell(0, 4, MOUTH - 1, B.FrostBeacon)
}
