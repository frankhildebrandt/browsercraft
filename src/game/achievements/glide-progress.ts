import type { Vec3 } from '../../world/grid'
import type { FlightAir } from '../glider'

/** Measure contiguous flights from accepted poses, allowing brief gaps between movement updates. */
export class GlideProgress {
  private previous?: Vec3
  private elapsed = 0
  private distance = 0

  reset() {
    this.previous = undefined
    this.elapsed = this.distance = 0
  }

  step(at: Vec3, dt: number, airAt: (at: Vec3) => FlightAir) {
    const previous = this.previous
    if (!previous) {
      this.previous = at
      return
    }
    this.elapsed = Math.min(.2, this.elapsed + dt)
    const horizontal = Math.hypot(at[0] - previous[0], at[2] - previous[2])
    const rise = at[1] - previous[1]
    if (horizontal === 0 && rise === 0) return
    const elapsed = this.elapsed
    this.previous = at
    this.elapsed = 0
    if (horizontal > elapsed * 36 + .1 || Math.abs(rise) > elapsed * 18 + .1) {
      this.distance = 0
      return
    }
    this.distance += horizontal
    const air = airAt([(at[0] + previous[0]) / 2, (at[1] + previous[1]) / 2, (at[2] + previous[2]) / 2])
    const lift = air.up > 1.5
    return {
      glide: horizontal,
      longGlide: this.distance,
      thermals: lift && air.source === 'thermal' ? Math.min(rise, (air.up - 1) * elapsed) : 0,
      cloudGlide: lift && air.source === 'street' ? horizontal : 0,
      ridgeGlide: lift && air.source === 'ridge' ? horizontal : 0,
    }
  }
}
