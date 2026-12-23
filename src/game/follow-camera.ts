import { CameraBoom } from 'slop3.js/camera/boom'
import { isSolid } from '../blocks/catalog'
import { solidOverlapsCell } from '../world/collision-shape'
import type { BlockReader, Vec3 } from '../world/grid'

export type ViewMode = 'first' | 'third'
type Submersion = (x: number, y: number, z: number) => boolean

/** Arm of the camera behind the figure while it wanders and, longer and higher, while it fights and must see its foe. */
const WANDERING = { distance: 3.65, shoulder: .82, lift: .3 }
const FIGHTING = { distance: 6.4, shoulder: 1.75, lift: 1.05 }
/** How fast the camera moves between the two, per second. */
const EASE_RATE = 3.2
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
  private readonly near = new CameraBoom({ ...WANDERING, step: STEP, minimum: MIN_DISTANCE })
  private readonly far = new CameraBoom({ ...FIGHTING, step: STEP, minimum: MIN_DISTANCE })
  /** Share of the way from the wandering to the fighting arm. */
  private share = 0
  /** Whether the figure fights. */
  fighting = false

  reset() {
    this.near.reset()
    this.far.reset()
    this.share = this.fighting ? 1 : 0
  }

  /** Sweep from the eyes without putting the camera through walls or across a waterline. */
  position(eye: Vec3, direction: Vec3, yaw: number, read: BlockReader, elapsed: number, submerged?: Submersion): Vec3 | null {
    const wetsEyes = submerged?.(...eye)
    const clear = (point: Vec3) => submerged?.(...point) === wetsEyes && cameraClear(point, read)
    this.share += (Number(this.fighting) - this.share) * -Math.expm1(-elapsed * EASE_RATE)
    const near = this.share < .995 ? this.near.position(eye, direction, yaw, elapsed, clear) : null
    const far = this.share > .005 ? this.far.position(eye, direction, yaw, elapsed, clear) : null
    if (!near || !far) return near ?? far
    return near.map((value, axis) => value + (far[axis] - value) * this.share) as Vec3
  }
}
