import { Block as B } from '../../../../block-ids'
import type { Vec3 } from '../../../../grid'
import { onOutline } from '../../../../prefabs/island/parts/glass-bud/plan'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { Side, turned } from '../../drawing/bearings'
import { eachInDisc } from '../../drawing/disc'
import { bearings } from '../../siting'
import { GALLERY, SHAFT, WRIST } from './plan'

/** Lower than this nobody fits under the gallery. */
const HEADROOM = 2
/** How much deeper the rock must lie at the fence of the gallery to move a hatch out there. */
const AT_FENCE = 2

type Ground = Pick<PrefabBuilder, 'ground'>

/** The lowest standing place under the gallery in front of one wrist, clear of the stair. */
function lowestPlace(p: Ground, side: 1 | -1): Vec3 {
  let foot: Vec3 | undefined, best = Infinity
  eachInDisc(GALLERY, (x, z) => {
    if (z * side < SHAFT || Math.max(Math.abs(x), Math.abs(z)) < SHAFT + 2) return
    const ground = p.ground(x, z), cost = ground + (onOutline(GALLERY, x, z) ? AT_FENCE : 0)
    if (cost >= best) return
    best = cost
    foot = [x, ground + 1, z]
  })
  return foot!
}

/** Foot of the ladder in front of one wrist and the turn towards its pier, which stands on the highest rock beside it. */
export function ladder(p: Ground, side: 1 | -1) {
  const foot = lowestPlace(p, side), [x, , z] = foot
  const rise = ([dx, dz]: typeof bearings[number]) => p.ground(x + dx, z + dz)
  const pier = bearings.reduce((best, next) => rise(next) > rise(best) ? next : best)
  return { foot, pier }
}

/**
 * In narrow clefts wrists and heat pipe close off the bottom. A ladder on a pier leads up through a hatch in the
 * gallery in front of each wrist.
 */
export function hatches(p: PrefabBuilder, floor: number) {
  for (const side of [-1, 1] as const) {
    const { foot: [x, y, z], pier } = ladder(p, side)
    if (floor - y < HEADROOM) continue
    p.post(x + pier[0], floor, z + pier[1], B.ScorchedKeystone)
    p.box(x, y, z, x, floor, z, B.IronLadder + (p.rotation + bearings.indexOf(pier)) % 4)
    p.cell(x, floor + 1, z, B.Air)
  }
}

/** Behind a wrist whoever slips off the path into the cleft climbs up beside its footing. */
export function pathLadders(p: PrefabBuilder) {
  const z = WRIST.back + 1
  for (const x of [-3, 3]) {
    const ground = p.ground(x, z)
    if (ground < -HEADROOM) p.box(x, ground + 1, z, x, 0, z, turned(p, B.IronLadder, x < 0 ? Side.right : Side.left))
  }
}
