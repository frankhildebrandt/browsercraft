import { CameraBoom } from 'slop3.js/camera/boom'
import { isSolid } from '../blocks/catalog'
import { solidOverlapsCell } from '../world/collision-shape'
import type { BlockReader, Vec3 } from '../world/grid'

export type ViewMode = 'first' | 'third'
type Submersion = (x: number, y: number, z: number) => boolean

const BOOM = 3.65
const SHOULDER = .82
const LIFT = .3
const RADIUS = .19
const STEP = .12
const MIN_DISTANCE = 1.05

export function cameraClear([x, y, z]: Vec3, read: BlockReader) {
  const min: Vec3 = [x - RADIUS, y - RADIUS, z - RADIUS]
  const max: Vec3 = [x + RADIUS, y + RADIUS, z + RADIUS]
  for (let bx = Math.floor(x - RADIUS); bx <= Math.floor(x + RADIUS); bx++) {
    for (let by = Math.floor(y - RADIUS); by <= Math.floor(y + RADIUS); by++) {
      for (let bz = Math.floor(z - RADIUS); bz <= Math.floor(z + RADIUS); bz++) {
        const id = read(bx, by, bz)
        if (!isSolid(id)) continue
        const cell: Vec3 = [bx, by, bz]
        if (solidOverlapsCell(id, cell, min, max, read)) return false
      }
    }
  }
  return true
}

export class FollowCamera {
  private readonly boom = new CameraBoom({ distance: BOOM, shoulder: SHOULDER, lift: LIFT, step: STEP, minimum: MIN_DISTANCE })

  reset() { this.boom.reset() }

  /** Sweep from the eyes without putting the camera through walls or across a waterline. */
  position(eye: Vec3, direction: Vec3, yaw: number, read: BlockReader, elapsed: number, submerged?: Submersion): Vec3 | null {
    const wetsEyes = submerged?.(...eye)
    return this.boom.position(eye, direction, yaw, elapsed,
      point => submerged?.(...point) === wetsEyes && cameraClear(point, read))
  }
}
