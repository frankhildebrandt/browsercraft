import { architectureDirections, architectureStates } from '../world/architecture-blocks'
import { boxOverlapsCell } from '../world/construction'
import { ladders } from '../world/ladder-gate-shapes'
import type { BlockReader, Vec3 } from '../world/grid'
import type { Movement } from './player'

export function ladderContact([x, y, z]: Vec3, read: BlockReader): number | undefined {
  const min: Vec3 = [x - .35, y - .06, z - .35]
  const max: Vec3 = [x + .35, y + .64, z + .35]
  for (let by = Math.floor(min[1]); by <= Math.floor(max[1]); by++) {
    for (let bz = Math.floor(min[2]); bz <= Math.floor(max[2]); bz++) {
      for (let bx = Math.floor(min[0]); bx <= Math.floor(max[0]); bx++) {
        const state = architectureStates.get(read(bx, by, bz))
        if (state?.block.form === 'ladder' && boxOverlapsCell(min, max, [bx, by, bz], ladders[state.direction].grip[0])) {
          return state.direction
        }
      }
    }
  }
}

export function ladderVelocity(direction: number, yaw: number, input: Movement, east: number, south: number, attached: boolean): Vec3 | undefined {
  const [dx, dz] = architectureDirections[direction]
  const toward = east * dx + south * dz
  const looksAtWall = -Math.sin(yaw) * dx - Math.cos(yaw) * dz > .2
  const down = input.descend || (input.forward < 0 && looksAtWall)
  const up = input.jump || (input.forward > 0 && looksAtWall)
  if (toward < -.35 && !down && !input.jump) return
  if (!attached && toward <= .35 && !down && !up) return
  const approach = !down && up ? Math.max(0, toward) : 0
  return [east + (approach - toward) * dx, down ? -2.5 : up ? 3.6 : 0, south + (approach - toward) * dz]
}
