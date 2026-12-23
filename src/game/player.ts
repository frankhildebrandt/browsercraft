import { movementAxes, turnLook, viewDirection } from 'slop3.js/input/look'
import { AxisSweep } from 'slop3.js/physics/sweep'
import { Block } from '../world/block-ids'
import { isSolid } from '../blocks/catalog'
import { bodyBounds as bounds, boxOverlapsCell, intersectsCells } from 'slop3.js/physics/cells'
import { solidOverlapsCell } from '../world/collision-shape'
import type { Box } from '../blocks/geometry'
import type { BlockReader, Vec3 } from '../world/grid'
import { isLava } from '../world/lava-level'
import { climbFrame, findClimb, type Climb } from 'slop3.js/physics/ledge'
import { ladderVelocity } from 'slop3.js/physics/ladder'
import { architectureDirections } from '../world/architecture-blocks'
import { ladderContact } from './ladder'
import { StepPose } from 'slop3.js/camera/step-pose'
import { GliderFlight, stillAir, type FlightAir } from './glider'
import { HorizontalImpulse } from 'slop3.js/physics/impulse'
import { restEye, type Rest } from './rest'
import { JumpTiming } from './jump-timing'
import { Rush } from './rush'

export const EYE = 1.62
export const BODY_HEIGHT = 1.78
const RADIUS = .3
const EPSILON = 1e-5
const STEP_UP = .51
const JUMP_SPEED = 7.17
const GRAVITY = 23
const FALL_SPEED_LIMIT = 24

export interface Pose { position: Vec3; yaw: number; pitch: number }

export { viewDirection }

export interface Movement { forward: number; strafe: number; jump: boolean; descend: boolean; fast: boolean }

export function bodyBounds(position: Vec3) {
  return bounds(position, RADIUS, BODY_HEIGHT)
}

export function bodyIntersects(position: Vec3, cell: Vec3, box?: Box): boolean {
  const [min, max] = bodyBounds(position)
  return boxOverlapsCell(min, max, cell, box)
}

export function bodyIntersectsBlock(position: Vec3, cell: Vec3, block: number, read: BlockReader) {
  const [min, max] = bodyBounds(position)
  return solidOverlapsCell(block, cell, min, max, read)
}

export const bodyClear = (position: Vec3, read: BlockReader) => !intersectsCells(bodyBounds(position), read, isSolid, solidOverlapsCell)
export const bodyInLava = (position: Vec3, read: BlockReader) => intersectsCells(bodyBounds(position), read, isLava, solidOverlapsCell)

export class PlayerController {
  travel = { walk: 0, climb: 0, swim: 0 }
  /** Whether the last step pushed off into a jump, and the fall speed it landed with, if it landed. */
  takeoff = false
  landing?: number
  flying = false
  grounded = false
  swimming = false
  private glider?: GliderFlight
  private air = stillAir
  private speed = 0
  private vertical = 0
  private east = 0
  private south = 0
  private readonly presentation = new StepPose()
  private charge?: Rush
  private readonly knock = new HorizontalImpulse({ ground: .16, air: .9, rest: .05 })
  private readonly jumping = new JumpTiming()
  private jumpBase?: number
  private climb?: Climb
  private ladder?: number
  private obstruction?: (position: Vec3) => boolean
  private readonly clear = (position: Vec3) => !this.obstruction?.(position) && bodyClear(position, this.read)
  private readonly sweep = new AxisSweep(this.clear, STEP_UP)

  constructor(
    public pose: Pose,
    private readonly read: BlockReader,
    private readonly submerged = (x: number, y: number, z: number) =>
      read(Math.floor(x), Math.floor(y), Math.floor(z)) === Block.Water,
    /** Share of the island gravity; below 1 the same jump rises higher and the fall takes longer. */
    private readonly gravity = 1,
    /** Without air the glider stays packed. */
    private readonly airless = false,
  ) {}

  /** Share of the walking and swimming speed left under a slow, a root or a stun from a fight. */
  pace = 1

  /** Set while the figure sits or lies; the eye then rests on the seat or the pillow instead of standing height. */
  rest?: Rest

  get eye(): Vec3 {
    if (this.rest) return restEye(this.pose.position, this.rest)
    const [x, y, z] = this.pose.position
    return [x, y + EYE, z]
  }

  get direction(): Vec3 {
    return viewDirection(this.pose, [0, 0, 0])
  }

  look(dx: number, dy: number, sensitivity: number) {
    turnLook(this.pose, dx, dy, sensitivity)
  }

  get walkingSpeed() { return this.grounded && !this.flying && !this.swimming ? this.speed : 0 }
  /** Horizontal speed in blocks per second, on foot, in the water or in the air. */
  get travelSpeed() { return this.speed }
  /** Speed of the air rushing past while falling or gliding; zero with support, in water and in creative flight. */
  get airspeed() { return this.grounded || this.flying || this.swimming ? 0 : Math.hypot(this.speed, this.vertical) }
  get gliding() { return this.glider !== undefined }
  get glidePose() { return this.glider?.pose }
  get glideSpeed() { return this.glider?.speed ?? 0 }
  get flightReadout() {
    return this.glider ? { air: this.air, vertical: this.vertical, groundSpeed: this.speed } : undefined
  }

  /** Fold an open glider, or open it where there is air to carry it and enough room around the player. */
  toggleGlider(): 'opened' | 'closed' | 'unavailable' | 'airless' {
    if (this.glider) {
      this.foldGlider()
      return 'closed'
    }
    if (this.airless) return 'airless'
    const [x, y, z] = this.pose.position
    if (this.swimming || this.grounded || this.climb || this.ladder !== undefined ||
      this.submerged(x, y + .1, z) || !this.clear([x, y - 1.25, z]) ||
      !this.clear([x, y + .8, z])) return 'unavailable'
    this.glider = new GliderFlight(this.pose.yaw, Math.max(this.speed, -this.vertical * .52))
    this.flying = false
    this.vertical = Math.min(-1.5, Math.max(-6.5, this.vertical))
    this.climb = this.jumpBase = undefined
    this.jumping.reset()
    return 'opened'
  }

  foldGlider() {
    this.glider = undefined
    this.air = stillAir
  }

  renderPose(blend: number) {
    const { body, eyeBase } = this.presentation.sample(this.pose.position, blend)
    const eye: Vec3 = this.rest ? restEye(body, this.rest) : [body[0], eyeBase + EYE, body[2]]
    return { position: body, eye, yaw: this.pose.yaw, pitch: this.pose.pitch }
  }

  stopHorizontal() {
    this.east = this.south = 0
    this.speed = 0
    this.presentation.reset()
  }

  /** Charge towards `to` and stop `reach` blocks before it. */
  rush(to: Vec3, reach: number) {
    if (this.flying || this.swimming || this.rest) return
    this.foldGlider()
    this.climb = undefined
    this.charge = new Rush(to, reach)
  }

  /** Throw the player with the velocity `impulse` of a blast: up at once and sideways until friction stops them. */
  push([east, up, south]: Vec3) {
    this.foldGlider()
    this.climb = this.jumpBase = undefined
    this.jumping.reset()
    this.ladder = undefined
    this.charge = undefined
    this.knock.push(east, south)
    if (up > 0) {
      this.vertical = Math.max(this.vertical, up)
      this.grounded = false
    }
  }

  teleport(pose: Pose) {
    this.knock.reset()
    this.charge = undefined
    this.jumping.reset()
    this.takeoff = false
    this.landing = undefined
    this.pose = pose
    this.flying = false
    this.foldGlider()
    this.grounded = false
    this.stopHorizontal()
    this.vertical = 0
    this.jumpBase = this.climb = undefined
    this.ladder = undefined
  }

  step(input: Movement, dt: number, obstruction?: (position: Vec3) => boolean, air = stillAir): number {
    const before: Vec3 = [...this.pose.position]
    const wasGrounded = this.grounded
    const wasGliding = this.gliding
    const climbingBefore = Boolean(this.climb || this.ladder !== undefined)
    this.sweep.stairRise = 0
    this.takeoff = false
    this.landing = undefined
    this.obstruction = obstruction
    const moved = this.advance(input, dt, air)
    this.obstruction = undefined
    this.speed = dt > 0 ? moved / dt : 0
    const onFoot = !wasGliding && !this.flying && !this.swimming && this.ladder === undefined && !this.climb
    const climbing = !wasGliding && !this.flying && !this.swimming && (climbingBefore || this.ladder !== undefined || this.climb)
    this.travel = { walk: onFoot && !climbing && (wasGrounded || this.grounded) ? moved : 0,
      climb: climbing ? Math.max(0, this.pose.position[1] - before[1]) : 0,
      swim: this.swimming && !this.flying ? Math.hypot(moved, this.pose.position[1] - before[1]) : 0 }
    const motion = this.grounded && !wasGrounded && (onFoot || wasGliding) ? 'landing'
      : onFoot && !this.grounded ? 'airborne' : 'steady'
    this.presentation.advance(before, this.pose.position[1] - before[1], this.sweep.stairRise, motion, dt)
    return moved
  }

  private advance(input: Movement, dt: number, air: FlightAir): number {
    const { position, yaw } = this.pose
    const [x, y, z] = position
    const wasSwimming = this.swimming
    this.swimming = this.submerged(x, y + .1, z)
    if (this.flying || this.swimming) this.foldGlider()
    if (this.glider) return this.advanceGlider(this.glider, input, dt, air)
    if (this.flying || this.swimming) {
      this.jumpBase = this.climb = this.charge = undefined
      this.jumping.reset()
    }
    if (this.climb) return this.advanceClimb(dt)
    const speed = this.flying ? (input.fast ? 15 : 8)
      : (this.swimming ? (input.fast ? 3.7 : 2.6) : input.fast ? 7.5 : 4.7) * this.pace
    const { east, south } = movementAxes(yaw, input, speed)
    const ladder = this.flying ? undefined : ladderContact(position, this.read)
    const grip = ladder === undefined ? undefined : ladderVelocity(architectureDirections[ladder], yaw, input, east, south, this.ladder === ladder)
    this.ladder = grip ? ladder : undefined
    if (grip) {
      this.east = east
      this.south = south
      this.move(0, grip[0] * dt)
      this.move(2, grip[2] * dt)
      const blocked = this.move(1, grip[1] * dt)
      this.grounded = (blocked && grip[1] < 0) ||
        (grip[1] === 0 && !this.clear([position[0], position[1] - .02, position[2]]))
      this.vertical = 0
      this.jumpBase = undefined
      this.jumping.reset()
      return Math.hypot(position[0] - x, position[2] - z)
    }
    if (this.flying) this.vertical = (Number(input.jump) - Number(input.descend)) * speed
    else if (this.swimming) this.vertical = input.jump ? 3.8 : input.descend ? (input.fast ? -7 : -4) : -.75
    else {
      const base = this.grounded ? y : this.vertical > 0 ? this.jumpBase : undefined
      if (input.jump && base !== undefined) {
        this.climb = findClimb(position, base, east, south, this.clear)
        if (this.climb) return this.advanceClimb(dt)
      }
      this.takeoff = this.jumping.step(input.jump, this.grounded, dt)
      if (this.grounded || this.takeoff) this.jumpBase = this.takeoff ? y : undefined
      if (this.takeoff) this.vertical = JUMP_SPEED
      if (input.jump && wasSwimming) this.vertical = 7.65
      this.vertical = Math.max(-FALL_SPEED_LIMIT, this.vertical - GRAVITY * this.gravity * dt)
    }

    const stepUp = this.grounded && this.vertical < 0 && !this.flying && !this.swimming
    const response = this.flying || this.swimming ? .085 : east || south ? .048 : .031
    const weight = -Math.expm1(-dt / response)
    this.east += (east - this.east) * weight
    this.south += (south - this.south) * weight
    const charge = this.charge?.step(position, dt)
    if (charge) [this.east, this.south] = charge
    else this.charge = undefined
    const [knockEast, knockSouth] = this.knock.step(dt, this.grounded)
    this.move(0, this.east * dt + knockEast, stepUp)
    this.move(2, this.south * dt + knockSouth, stepUp)
    const moved = Math.hypot(position[0] - x, position[2] - z)
    if (charge && Rush.stalled(moved, charge, dt)) this.stopRush(y, charge)
    let collided = this.move(1, this.vertical * dt)
    if (stepUp && moved > EPSILON && !collided) collided = this.sweep.settleStep(position, y)
    const supported = collided && this.vertical < 0
    if (supported && !this.grounded) this.landing = -this.vertical
    this.grounded = supported
    if (collided) this.vertical = 0
    return moved
  }

  /** A charge ran into something: hop over a step, climb a ledge and run on, or give up. */
  private stopRush(base: number, [east, south]: readonly [number, number]) {
    if (!this.grounded) return
    const [x, y, z] = this.pose.position, pace = Math.hypot(east, south)
    if (this.clear([x + east / pace * .5, y + 1.02, z + south / pace * .5])) this.vertical = JUMP_SPEED
    else if (!(this.climb = findClimb(this.pose.position, base, east, south, this.clear))) this.charge = undefined
  }

  private advanceGlider(glider: GliderFlight, input: Movement, dt: number, air: FlightAir) {
    const { position } = this.pose
    const [x, , z] = position
    const turn = glider.step(-input.forward, input.strafe, dt)
    this.pose.yaw = (this.pose.yaw + turn) % (Math.PI * 2)
    this.air = air
    this.east = -Math.sin(glider.yaw) * glider.speed + air.east
    this.south = -Math.cos(glider.yaw) * glider.speed + air.south
    this.vertical += (glider.verticalIn(air) - this.vertical) * -Math.expm1(-dt / .36)
    const eastCollision = this.move(0, this.east * dt)
    const southCollision = this.move(2, this.south * dt)
    const verticalCollision = this.move(1, this.vertical * dt)
    this.grounded = verticalCollision && this.vertical < 0
    if (verticalCollision) this.vertical = 0
    this.swimming = this.submerged(position[0], position[1] + .1, position[2])
    if (eastCollision || southCollision || verticalCollision || this.swimming) {
      this.foldGlider()
      if (eastCollision || southCollision) this.east = this.south = 0
    }
    return Math.hypot(position[0] - x, position[2] - z)
  }

  private advanceClimb(dt: number) {
    this.east = this.south = 0
    const climb = this.climb!
    const { axis } = climb
    const position = this.pose.position
    const before = position[axis]
    const frame = climbFrame(climb, dt)
    this.vertical = 0
    this.grounded = false
    this.jumpBase = undefined
    if (this.move(1, frame.y - position[1]) || this.move(axis, frame.horizontal - position[axis])) {
      this.climb = undefined
    } else if (frame.finished) {
      this.move(1, climb.top - position[1])
      this.grounded = !this.clear([position[0], position[1] - .025, position[2]])
      this.climb = undefined
    }
    return Math.abs(position[axis] - before)
  }

  private move(axis: 0 | 1 | 2, amount: number, stepUp = false) {
    return this.sweep.move(this.pose.position, axis, amount, stepUp)
  }
}
