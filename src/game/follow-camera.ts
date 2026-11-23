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
  private extension = 1

  reset() {
    this.extension = 1
  }

  /** Sweep from the eyes without putting the camera through walls or across a waterline. */
  position(eye: Vec3, direction: Vec3, yaw: number, read: BlockReader, elapsed: number, submerged?: Submersion): Vec3 | null {
    const delta: Vec3 = [
      -direction[0] * BOOM + Math.cos(yaw) * SHOULDER,
      -direction[1] * BOOM + LIFT,
      -direction[2] * BOOM - Math.sin(yaw) * SHOULDER,
    ]
    const at = (t: number): Vec3 => [eye[0] + delta[0] * t, eye[1] + delta[1] * t, eye[2] + delta[2] * t]
    const length = Math.hypot(...delta)
    const steps = Math.ceil(length / STEP)
    const wetsEyes = submerged?.(...eye)
    let limit = 1
    for (let step = 1; step <= steps; step++) {
      const candidate = at(step / steps)
      if (submerged?.(...candidate) === wetsEyes && cameraClear(candidate, read)) continue
      limit = (step - 1) / steps
      break
    }
    this.extension = Math.min(limit, this.extension + elapsed * 3)
    return length * this.extension >= MIN_DISTANCE ? at(this.extension) : null
  }
}
