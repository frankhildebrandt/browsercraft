/** Seconds after which a push keeps a third of its speed, on the ground and in the air. */
const GROUND_FADE = .16
const AIR_FADE = .9
/** Below this horizontal speed in blocks per second, a push is over. */
const REST = .05

/** The horizontal speed a blast gave a body, which it keeps on top of its own movement until friction eats it. */
export class Knockback {
  private east = 0
  private south = 0

  push(east: number, south: number) {
    this.east += east
    this.south += south
  }

  reset() { this.east = this.south = 0 }

  /** The horizontal shift in blocks over `dt` seconds; the push fades fast on the ground and slowly in the air. */
  step(dt: number, grounded: boolean): [east: number, south: number] {
    if (!this.east && !this.south) return [0, 0]
    const fade = Math.exp(-dt / (grounded ? GROUND_FADE : AIR_FADE))
    this.east *= fade
    this.south *= fade
    if (Math.hypot(this.east, this.south) < REST) this.reset()
    return [this.east * dt, this.south * dt]
  }
}
