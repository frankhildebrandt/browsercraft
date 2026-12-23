import type { Vec3 } from '../world/grid'

/** Blocks a second of a character that charges at its foe. */
const RUSH_SPEED = 25
/** A charge that has not arrived after this many seconds is over. */
const RUSH_SECONDS = 1.2
/** Slower than this share of its speed a charge has run into something. */
const STALLED = .15

/** A charge towards a place, which ends `reach` blocks before it, at an obstacle or after a moment. */
export class Rush {
  private left = RUSH_SECONDS

  constructor(private readonly to: Vec3, private readonly reach: number) {}

  /** The velocity east and south at `position` for the next `dt` seconds, or undefined once the charge is over. */
  step([x, , z]: Vec3, dt: number): readonly [number, number] | undefined {
    this.left -= dt
    const east = this.to[0] - x, south = this.to[2] - z
    const distance = Math.hypot(east, south), rest = distance - this.reach
    if (rest <= .05 || this.left <= 0) return
    const speed = Math.min(RUSH_SPEED, rest / dt)
    return [east / distance * speed, south / distance * speed]
  }

  /** Whether `moved` blocks in `dt` seconds mean that something is in the way. */
  static stalled(moved: number, [east, south]: readonly [number, number], dt: number) { return moved < Math.hypot(east, south) * dt * STALLED }
}
