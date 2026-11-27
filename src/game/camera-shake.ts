import type { Vec3 } from '../world/grid'

/** Distance in blocks beyond which a blast does not shake the camera. */
const SHAKE_REACH = 48
/** Largest camera offset in blocks, right beside a blast. */
const MAX_SHAKE = .32
/** Share of the shake left after one second. */
const DECAY = .015
const RATES = [31, 37, 43] as const

/** How strongly a blast at `distance` blocks shakes the camera, as its largest offset in blocks. */
export const shakeFor = (distance: number) => MAX_SHAKE * Math.max(0, 1 - distance / SHAKE_REACH) ** 2

/** A decaying camera tremble after blasts; stronger kicks replace weaker ones instead of adding up. */
export class CameraShake {
  private strength = 0
  private time = 0

  kick(amount: number) { this.strength = Math.min(MAX_SHAKE, Math.max(this.strength, amount)) }

  /** The camera offset for a frame `dt` seconds after the last one. */
  offset(dt: number): Vec3 {
    if (this.strength < .002) {
      this.strength = 0
      return [0, 0, 0]
    }
    this.time += dt
    this.strength *= DECAY ** dt
    const [x, y, z] = RATES.map((rate, axis) => Math.sin(this.time * rate + axis * 2.1) * this.strength)
    return [x, y, z]
  }
}
