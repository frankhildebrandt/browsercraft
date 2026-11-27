import type { BlockReader, Vec3 } from '../../world/grid'
import { raycast } from '../../world/raycast'
import { EYE, viewDirection, type Pose } from '../player'

export const SIGHT_RANGE = 40
const SIGHT_INTERVAL = .3
const FOOTING = .05

/** Samples the block a player stands on and the first visible block along their view a few times per second. */
export class BlockSight {
  private wait = 0
  private readonly eye: Vec3 = [0, 0, 0]
  private readonly view: Vec3 = [0, 0, 0]

  constructor(private readonly read: BlockReader, private readonly saw: (id: number) => void) {}

  step(pose: Pose, dt: number) {
    this.wait -= dt
    if (this.wait > 0) return
    this.wait = SIGHT_INTERVAL
    const [x, y, z] = pose.position
    this.saw(this.read(Math.floor(x), Math.floor(y - FOOTING), Math.floor(z)))
    const hit = raycast(this.eyeOf(pose), viewDirection(pose, this.view), this.read, SIGHT_RANGE, true)
    if (hit) this.saw(hit.block)
  }

  /** Move the reused eye vector to the eye height of a pose. */
  private eyeOf({ position: [x, y, z] }: Pose) {
    this.eye[0] = x
    this.eye[1] = y + EYE
    this.eye[2] = z
    return this.eye
  }
}
