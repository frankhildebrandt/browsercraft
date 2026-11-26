const MIN_SPEED = 8.5
const CRUISE_SPEED = 12
const MAX_SPEED = 25
const RAISE = .24
const DIVE = .42
const BANK = .42

export interface GliderPose {
  readonly yaw: number
  readonly pitch: number
  readonly bank: number
}

export interface FlightAir {
  readonly east: number
  readonly south: number
  readonly up: number
  readonly source?: 'thermal' | 'ridge' | 'street' | 'lee'
}

export const stillAir: FlightAir = { east: 0, south: 0, up: 0 }
const MAX_CLIMB = 15

const response = (dt: number, seconds: number) => -Math.expm1(-dt / seconds)
const clampInput = (value: number) => Math.max(-1, Math.min(1, value))

/** The wing trades airspeed for sink rate independently of the surrounding wind. */
export class GliderFlight {
  pitch = 0
  bank = 0
  speed: number
  sink = 1.5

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
    const targetSink = 1.15 + (this.speed - 9) ** 2 * .039 + Math.abs(this.bank) * 1.5
    this.sink += (targetSink - this.sink) * response(dt, .3)
    const brakeTurn = flare ? 1 + tilt * .72 : 1
    const yaw = -Math.tan(this.bank) * 9.81 * brakeTurn / this.speed * dt
    this.yaw = (this.yaw + yaw) % (Math.PI * 2)
    return yaw
  }

  verticalIn(air: FlightAir) { return Math.min(MAX_CLIMB, air.up - this.sink) }

  get pose(): GliderPose { return { yaw: this.yaw, pitch: this.pitch, bank: this.bank } }
}
