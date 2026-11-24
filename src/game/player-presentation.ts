import type { Vec3 } from '../world/grid'

const STAIR_RELAXATION = .073
const STAIR_OFFSET_LIMIT = .52
const AIR_RELAXATION = .028
const LANDING_RELAXATION = .044
const AIR_OFFSET_LIMIT = .24
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
type VerticalMotion = 'steady' | 'airborne' | 'landing'

/** Sample the fixed-step pose and ease vertical camera impulses without moving the collider. */
export class PlayerPresentation {
  private before?: Vec3
  private beforeHeight = 0
  private stairOffset = 0
  private airOffset = 0

  reset() {
    this.before = undefined
    this.stairOffset = this.airOffset = 0
  }

  advance(start: Vec3, rise: number, stairRise: number, motion: VerticalMotion, dt: number) {
    this.before = start
    this.beforeHeight = start[1] + this.stairOffset + this.airOffset
    const offset = this.stairOffset - stairRise
    this.stairOffset = Math.max(-STAIR_OFFSET_LIMIT, Math.min(STAIR_OFFSET_LIMIT, offset)) * Math.exp(-dt / STAIR_RELAXATION)
    const airOffset = this.airOffset - (motion === 'steady' ? 0 : rise - stairRise)
    const response = motion === 'airborne' ? AIR_RELAXATION : LANDING_RELAXATION
    this.airOffset = Math.max(-AIR_OFFSET_LIMIT, Math.min(AIR_OFFSET_LIMIT, airOffset * Math.exp(-dt / response)))
  }

  sample(position: Vec3, blend: number) {
    const [x, y, z] = position
    const [px, py, pz] = this.before ?? position
    const body: Vec3 = [lerp(px, x, blend), lerp(py, y, blend), lerp(pz, z, blend)]
    const eyeBase = this.before ? lerp(this.beforeHeight, y + this.stairOffset + this.airOffset, blend) : body[1]
    return { body, eyeBase }
  }
}
