import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { stoneApproach } from '../entrance-steps'
import { DISH, FOCUS, PLAN, along, dishAxis, faceAt, type EchoPlan } from './layout'

/** Width of the forecourt beyond the wall ends and its depth in front of them. */
const COURT = { z: -2, depth: 7.5, over: 3.5 } as const

/**
 * 1 on the rim of the forecourt, smaller inside: half an ellipse with full corners, so that visitors get round the
 * ends of the wall.
 */
const courtRadius = (u: number, z: number, half: number) =>
  Math.cbrt(Math.abs(u / (half + COURT.over)) ** 3 + Math.abs((z - COURT.z) / COURT.depth) ** 3)
const inCourt = (u: number, z: number, half: number) => u >= -half && z < COURT.z && courtRadius(u, z, half) <= 1

/**
 * Carry the whole site on gypsum: a terrace behind the wall, a shallow step down to the round forecourt and sand
 * drifted against its front, so that the platform grows out of the dune instead of ending in a cliff.
 */
export function echoGround(p: PrefabBuilder, plan: EchoPlan) {
  const { half } = plan, dish = dishAxis(plan)
  for (let u = -half; u <= dish + DISH.half; u++) for (let z = PLAN.front; z <= PLAN.back; z++) {
    const x = along(plan, u)
    if (z >= COURT.z) {
      p.post(x, 0, z, B.Gypsum)
      p.cell(x, 0, z, B.IvoryTile)
    } else if (inCourt(u, z, half)) courtFloor(p, plan, u, z)
    else drift(p, x, z, Math.min(8 * (courtRadius(u, z, half) - 1), u >= dish - DISH.half - 1 ? COURT.z - z : Infinity))
  }
  callingStone(p, plan)
  if (opensToHollow(p, plan)) p.place(flight => stoneApproach(flight, 0, { tread: B.LimestoneStairs, footing: B.Gypsum }),
    [along(plan, half + PLAN.gap), 0, PLAN.back + 1], undefined)
}

/**
 * Placement refuses a site without an approach. A mirror that would stare into the next dune, or a platform that
 * would tower over the hollow, therefore gets none.
 */
function opensToHollow(p: PrefabBuilder, plan: EchoPlan) {
  const view = p.ground(along(plan, 0), PLAN.front - 7) <= 5
  const footing = [-plan.half, 0, plan.half, dishAxis(plan) + DISH.half].every(u =>
    [PLAN.front, COURT.z, PLAN.back].every(z => p.ground(along(plan, u), z) >= -11))
  return view && footing
}

/** Floor row -1 behind the first step, with a curb on the rim that keeps visitors from walking off the platform. */
function courtFloor(p: PrefabBuilder, plan: EchoPlan, u: number, z: number) {
  const x = along(plan, u), { half } = plan
  p.box(x, 0, z, x, 1, z, B.Air)
  p.post(x, -1, z, B.Gypsum)
  if (z === COURT.z - 1) p.cell(x, 0, z, B.LimestoneHalf)
  else p.cell(x, -1, z, (u + z) % 2 === 0 ? B.IvoryTile : B.LimestoneAshlar)
  const rim = [[1, 0], [-1, 0], [0, -1]].some(([du, dz]) => !inCourt(u + du, z + dz, half))
  if (rim) p.cell(x, 0, z, B.LimestoneAshlar)
}

/** White sand leaning against the platform, one block lower for every block of distance. */
function drift(p: PrefabBuilder, x: number, z: number, distance: number) {
  const top = -1 - Math.round(distance)
  if (p.ground(x, z) < top) p.post(x, top, z, B.WhiteSand)
}

/** The calling stone in the focus of the mirror, ringed by a compass mosaic, with thorn pears and lamps on the rim. */
function callingStone(p: PrefabBuilder, plan: EchoPlan) {
  for (let u = -2; u <= 2; u++) for (let z = FOCUS - 2; z <= FOCUS + 2; z++) {
    const ring = Math.round(Math.hypot(u, z - FOCUS))
    if (ring <= 2) p.cell(along(plan, u), -1, z, ring === 1 ? B.IvoryTile : B.CompassMosaic)
  }
  p.cell(along(plan, 0), 0, FOCUS, B.ChartPlinth)
  for (const u of [-6, 6]) {
    p.cell(along(plan, u), 0, PLAN.front + 1, B.IvoryTile)
    p.cell(along(plan, u), 1, PLAN.front + 1, B.SaltLantern)
    p.cell(along(plan, u - Math.sign(u)), 0, FOCUS, B.ClayPlanter)
    p.cell(along(plan, u - Math.sign(u)), 1, FOCUS, B.ThornPearBush)
  }
  p.workspot('sweep', along(plan, 2), FOCUS + 1, [along(plan, 0), FOCUS], 0)
  p.workspot('harvest', along(plan, -4), FOCUS, [along(plan, -5), FOCUS], 0)
}

/** Sand blown into the corners between the mirror and its forecourt. */
export function sandDrifts(p: PrefabBuilder, plan: EchoPlan) {
  const { half } = plan
  for (let u = -half; u <= half; u++) {
    if (Math.abs(u) < half - 4) continue
    const z = faceAt(u) - 3
    if (z >= COURT.z) p.cell(along(plan, u), 1, z, B.WhiteSand)
  }
}
