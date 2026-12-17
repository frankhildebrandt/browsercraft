import { intersectBox } from 'slop3.js/geometry/intersections'
import { BODY_HEIGHT } from '../player'
import type { Vec3 } from '../../world/grid'

/** A figure that can be aimed at, standing with its feet at `pose.position`. */
export interface AimTarget { readonly id: number; readonly pose: { readonly position: Vec3 } }

/** How far a player can reach to talk to an NPC. */
export const TALK_REACH = 4
const HALF_WIDTH = .4

const bodyBox = [[-HALF_WIDTH, 0, -HALF_WIDTH], [HALF_WIDTH, BODY_HEIGHT, HALF_WIDTH]] as const

/**
 * The id of the nearest NPC hit by the look ray within `reach` and before the aimed block at `blockDistance`, so an
 * NPC in front of a block takes the use action instead of the block.
 */
export function aimNpc(eye: Vec3, direction: Vec3, figures: readonly AimTarget[], blockDistance: number,
  reach = TALK_REACH): number | undefined {
  let best: number | undefined, bestDistance = Math.min(reach, blockDistance)
  for (const { id, pose } of figures) {
    const distance = intersectBox(eye, direction, pose.position, bodyBox, 0, Infinity, 1e-9)?.distance
    if (distance === undefined || distance > bestDistance) continue
    best = id
    bestDistance = distance
  }
  return best
}
