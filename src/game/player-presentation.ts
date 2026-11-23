import type { Vec3 } from '../world/grid'

const STAIR_RELAXATION = .073
const STAIR_OFFSET_LIMIT = .52
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** Sample the fixed-step pose and ease stair impulses for the camera without moving the collider. */
export class PlayerPresentation {
  private before?: Vec3
  private beforeHeight = 0
  private stairOffset = 0

  reset() {
    this.before = undefined
    this.stairOffset = 0
  }

  advance(start: Vec3, stairRise: number, dt: number) {
    this.before = start
    this.beforeHeight = start[1] + this.stairOffset
    const offset = this.stairOffset - stairRise
    this.stairOffset = Math.max(-STAIR_OFFSET_LIMIT, Math.min(STAIR_OFFSET_LIMIT, offset)) * Math.exp(-dt / STAIR_RELAXATION)
  }

  sample(position: Vec3, blend: number) {
    const [x, y, z] = position
    const [px, py, pz] = this.before ?? position
    const body: Vec3 = [lerp(px, x, blend), lerp(py, y, blend), lerp(pz, z, blend)]
    const eyeBase = this.before ? lerp(this.beforeHeight, y + this.stairOffset, blend) : body[1]
    return { body, eyeBase }
  }
}
