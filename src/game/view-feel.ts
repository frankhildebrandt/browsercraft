/** Speed in blocks per second up to which the view keeps its normal width: a brisk walk. */
const CALM_SPEED = 4.9
/** Largest share by which speed widens the view, and the extra speed that reaches about two thirds of it. */
const MAX_WIDENING = .09
const WIDENING_SPEED = 3.2
/** How fast the width follows the speed, per second. */
const WIDENING_RATE = 6
const SETTLED = .0005
/** Fall speed an ordinary jump lands with; only harder landings bend the knees noticeably. */
const SOFT_LANDING = 6
const DIP_PER_SPEED = .014
const MAX_DIP = .2
const DIP_SECONDS = .32

/** Gives speed and heavy landings weight: the view widens in a sprint or a flight and dips when the figure lands. */
export class ViewFeel {
  private widening = 0
  private depth = 0
  private age = DIP_SECONDS

  reset() {
    this.widening = this.depth = 0
    this.age = DIP_SECONDS
  }

  /** Let the view sink after a landing at `speed` blocks per second. */
  land(speed: number) {
    const depth = Math.min(MAX_DIP, (speed - SOFT_LANDING) * DIP_PER_SPEED)
    if (depth <= this.dip) return
    this.depth = depth
    this.age = 0
  }

  advance(elapsed: number, speed: number) {
    const target = MAX_WIDENING * -Math.expm1(-Math.max(0, speed - CALM_SPEED) / WIDENING_SPEED)
    const next = this.widening + (target - this.widening) * -Math.expm1(-elapsed * WIDENING_RATE)
    this.widening = Math.abs(target - next) < SETTLED ? target : next
    this.age = Math.min(DIP_SECONDS, this.age + elapsed)
  }

  /** Factor for the camera zoom, below 1 while the view is wider. */
  get zoom() { return 1 - this.widening }

  /** Blocks the eye sinks right now: down quickly, back up slowly. */
  get dip() {
    const phase = this.age / DIP_SECONDS
    return this.depth * (phase < .25 ? phase / .25 : (1 - (phase - .25) / .75) ** 2)
  }
}
