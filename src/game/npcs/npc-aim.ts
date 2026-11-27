import { BODY_HEIGHT } from '../player'
import type { Vec3 } from '../../world/grid'

/** A figure that can be aimed at, standing with its feet at `pose.position`. */
export interface AimTarget { readonly id: number; readonly pose: { readonly position: Vec3 } }

/** How far a player can reach to talk to an NPC. */
export const TALK_REACH = 4
const HALF_WIDTH = .4

/** Distance along the unit ray from `eye` in `direction` at which it enters the body standing at `feet`. */
function bodyEntry(eye: Vec3, direction: Vec3, feet: Vec3): number | undefined {
  let near = 0, far = Infinity
  for (let axis = 0; axis < 3; axis++) {
    const low = axis === 1 ? feet[1] : feet[axis] - HALF_WIDTH
    const high = axis === 1 ? feet[1] + BODY_HEIGHT : feet[axis] + HALF_WIDTH
    if (Math.abs(direction[axis]) < 1e-9) {
      if (eye[axis] < low || eye[axis] > high) return
      continue
    }
    const a = (low - eye[axis]) / direction[axis], b = (high - eye[axis]) / direction[axis]
    near = Math.max(near, Math.min(a, b))
    far = Math.min(far, Math.max(a, b))
    if (far < near) return
  }
  return near
}

/**
 * The id of the nearest NPC hit by the look ray within `reach` and before the aimed block at `blockDistance`, so an
 * NPC in front of a block takes the use action instead of the block.
 */
export function aimNpc(eye: Vec3, direction: Vec3, figures: readonly AimTarget[], blockDistance: number,
  reach = TALK_REACH): number | undefined {
  let best: number | undefined, bestDistance = Math.min(reach, blockDistance)
  for (const { id, pose } of figures) {
    const distance = bodyEntry(eye, direction, pose.position)
    if (distance === undefined || distance > bestDistance) continue
    best = id
    bestDistance = distance
  }
  return best
}
