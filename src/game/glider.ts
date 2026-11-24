const MIN_SPEED = 6
const CRUISE_SPEED = 10
const MAX_SPEED = 17
const RAISE = .24
const DIVE = .42
const BANK = .42

export interface GliderPose {
  readonly yaw: number
  readonly pitch: number
  readonly bank: number
}

const response = (dt: number, seconds: number) => -Math.expm1(-dt / seconds)
const clampInput = (value: number) => Math.max(-1, Math.min(1, value))

/** Gliding always loses altitude, with pitch trading forward speed against sink rate. */
export class GliderFlight {
  pitch = 0
  bank = 0
  speed: number
  sink = 2.65

  constructor(public yaw: number, speed: number) {
    this.speed = Math.max(CRUISE_SPEED, Math.min(MAX_SPEED, speed))
  }

  step(pitchInput: number, turn: number, dt: number) {
    const pitch = clampInput(pitchInput)
    this.pitch += (pitch * (pitch >= 0 ? RAISE : DIVE) - this.pitch) * response(dt, .27)
    this.bank += (clampInput(turn) * BANK - this.bank) * response(dt, .23)
    const flare = this.pitch >= 0
    const tilt = this.pitch / (flare ? RAISE : DIVE)
    const targetSpeed = CRUISE_SPEED + tilt * (flare ? MIN_SPEED - CRUISE_SPEED : CRUISE_SPEED - MAX_SPEED)
    this.speed += (targetSpeed - this.speed) * response(dt, .58)
    const targetSink = 2.65 + tilt * (flare ? -1.25 : -4.85) + Math.abs(this.bank) * 1.3
    this.sink += (targetSink - this.sink) * response(dt, .3)
    const yaw = -this.bank / BANK * (.65 + this.speed * .032) * dt
    this.yaw = (this.yaw + yaw) % (Math.PI * 2)
    return yaw
  }

  get pose(): GliderPose { return { yaw: this.yaw, pitch: this.pitch, bank: this.bank } }
}
