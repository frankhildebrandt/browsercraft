import { Block as B } from '../../../../block-ids'
import { regionalBlockIds } from '../../../../regional-block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { MIRROR, PLAN, along, faceAt, facingHollow, rearAt, risingAlong, skinAt, type EchoPlan } from './layout'

/** Depth of a strut in row `y`: four blocks at its foot, one at the crown. */
const strutDepth = (y: number) => Math.ceil(4 * (MIRROR.top + .5 - y) / MIRROR.top)

/** What the visible inner face and the cast body behind it are made of. */
export interface MirrorFinish { readonly skin: number; readonly weathered: boolean }

/** The wall itself: an arc in plan and hollow in section, with a walk between two parapets along its crown. */
export function mirrorWall(p: PrefabBuilder, plan: EchoPlan, { skin, weathered }: MirrorFinish) {
  const { half } = plan, { top } = MIRROR
  for (let u = -half; u <= half; u++) {
    const x = along(plan, u), rear = rearAt(u)
    // The ends stand on the lower forecourt and need a footing in the row of the terrace floor.
    p.box(x, 0, skinAt(u, 1), x, 0, rear, B.Limewash)
    for (let y = 1; y <= top; y++) {
      const front = skinAt(u, y)
      p.box(x, y, front, x, y, rear, B.Limewash)
      p.cell(x, y, front, weathered && bare(u, y) ? B.Gypsum : skin)
    }
    // Green copper at the foot and along the crown draws the crescent against the sand.
    p.cell(x, 1, skinAt(u, 1), B.OxidizedCopper)
    p.cell(x, top, skinAt(u, top), B.CopperRoof + facingHollow(p))
  }
  // The slit behind the calling stone leads through the wall into the listener's room.
  p.box(along(plan, 0), 1, skinAt(0, 1), along(plan, 0), 2, rearAt(0), B.Air)
  struts(p, plan)
  crownWalk(p, plan)
}

/** Patches where the plaster has come off, larger towards the foot of the wall. */
const bare = (u: number, y: number) => Math.sin(u * 1.7 + 1) + Math.cos(y * 1.9 + u * .6) > .35 + y * .17

/** Triangular struts behind the wall with a passage at their foot; the middle pair stands twice as far apart. */
function struts(p: PrefabBuilder, plan: EchoPlan) {
  const { half } = plan
  for (const side of [-1, 1]) for (let u = MIRROR.bay; u <= half; u += MIRROR.spacing) {
    // At the far end the stair to the crown takes the place of the last strut.
    if (side < 0 && u === half) continue
    const x = along(plan, side * u), rear = rearAt(u)
    for (let y = 1; y < MIRROR.top; y++) p.box(x, y, rear + 1, x, y, rear + strutDepth(y), B.Limewash)
    if (side > 0 && u > MIRROR.bay) p.box(x, 1, rear + 1, x, 2, rear + 1, B.Air)
  }
}

/** First step of the crown stair on the wall's axis; it climbs one block per column towards the middle. */
export const stairFoot = ({ half }: EchoPlan) => -(half - 1)

/**
 * A flight two blocks deep, so that its lane stays connected where the arc steps back. It is built after the
 * listener's room, whose canvas it crosses.
 */
export function crownStair(p: PrefabBuilder, plan: EchoPlan) {
  for (let y = 1; y <= MIRROR.top; y++) {
    const u = stairFoot(plan) + y - 1, x = along(plan, u), rear = rearAt(u)
    // Over the listener's room the flight only rests on the wall, the canvas passes below it.
    const base = u >= -MIRROR.bay ? y - 1 : 1
    if (y > base) p.box(x, base, rear + 1, x, y - 1, rear + 2, B.Limewash)
    p.box(x, y, rear + 1, x, y, rear + 2, B.LimestoneStairs + risingAlong(p, plan, 1))
    // The struts on this side end under the flight.
    if (y < MIRROR.top) p.box(x, y + 1, rear + 1, x, MIRROR.top, rear + 2, B.Air)
  }
}

/** Relief blocks crown both edges of the walk behind the copper cornice, open where the stair arrives. */
function crownWalk(p: PrefabBuilder, plan: EchoPlan) {
  const { half } = plan, y = MIRROR.top + 1, crown = regionalBlockIds.gipsduenen
  const arrival = stairFoot(plan) + MIRROR.top - 1
  for (let u = -half; u <= half; u++) {
    const x = along(plan, u), front = faceAt(u)
    // Where the arc steps back, the front parapet follows it round the corner.
    const corner = Math.abs(u) < half ? Math.max(front, faceAt(u - 1), faceAt(u + 1)) : front
    p.box(x, y, front, x, y, corner, crown)
    if (u !== arrival) p.cell(x, y, rearAt(u), crown)
  }
  for (const end of [-half, half]) p.box(along(plan, end), y, faceAt(end), along(plan, end), y, rearAt(end), crown)
  // The watcher looks out over the forecourt into the hollow.
  p.workspot('watch', along(plan, 1), faceAt(1) + 1, [along(plan, 1), PLAN.front], y)
}
