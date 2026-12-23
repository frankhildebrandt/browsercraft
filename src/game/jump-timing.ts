/** Seconds a jump still counts after the feet left an edge. */
const LATE_SECONDS = .1
/** Seconds a jump pressed in the air waits for the ground. */
const EARLY_SECONDS = .12

/** Forgives a jump pressed slightly too early or too late, without ever granting a second one in the air. */
export class JumpTiming {
  private early = 0
  private late = 0
  private held = false

  /** Forget both margins, as after a teleport, a blast, a swim or a climb. A key still held has to be pressed again. */
  reset() {
    this.early = this.late = 0
    this.held = true
  }

  /** Whether the player takes off in this step. Holding the key on the ground keeps jumping. */
  step(pressed: boolean, supported: boolean, dt: number) {
    this.early = pressed && !this.held ? EARLY_SECONDS : Math.max(0, this.early - dt)
    this.late = supported ? LATE_SECONDS : Math.max(0, this.late - dt)
    this.held = pressed
    const leap = supported && pressed || this.late > 0 && this.early > 0
    if (leap) this.early = this.late = 0
    return leap
  }
}
