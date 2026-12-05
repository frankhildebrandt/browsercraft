import { Block } from '../world/block-ids'
import { isSolid } from '../blocks/catalog'
import { boxOverlapsCell } from '../world/construction'
import { solidOverlapsCell } from '../world/collision-shape'
import type { Box } from '../blocks/geometry'
import type { BlockReader, Vec3 } from '../world/grid'
import { isLava } from '../world/lava-level'
import { climbFrame, findClimb } from './ledge'
import type { Climb } from './ledge'
import { ladderContact, ladderVelocity } from './ladder'
import { PlayerPresentation } from './player-presentation'
import { GliderFlight, stillAir, type FlightAir } from './glider'
import { Knockback } from './knockback'
import { restEye, type Rest } from './rest'

export const EYE = 1.62
export const BODY_HEIGHT = 1.78
const RADIUS = .3
const EPSILON = 1e-5
const STEP_UP = .51
const JUMP_SPEED = 7.17

export interface Pose { position: Vec3; yaw: number; pitch: number }

/** Write the unit view direction of a pose into `out` and return it. */
export function viewDirection({ yaw, pitch }: Pick<Pose, 'yaw' | 'pitch'>, out: Vec3): Vec3 {
  out[0] = -Math.sin(yaw) * Math.cos(pitch)
  out[1] = Math.sin(pitch)
  out[2] = -Math.cos(yaw) * Math.cos(pitch)
  return out
}
export interface Movement { forward: number; strafe: number; jump: boolean; descend: boolean; fast: boolean }

export function bodyBounds([x, y, z]: Vec3): [Vec3, Vec3] {
  return [[x - RADIUS, y, z - RADIUS], [x + RADIUS, y + BODY_HEIGHT, z + RADIUS]]
}

export function bodyIntersects(position: Vec3, cell: Vec3, box?: Box): boolean {
  const [min, max] = bodyBounds(position)
  return boxOverlapsCell(min, max, cell, box)
}

export function bodyIntersectsBlock(position: Vec3, cell: Vec3, block: number, read: BlockReader) {
  const [min, max] = bodyBounds(position)
  return solidOverlapsCell(block, cell, min, max, read)
}

function bodyContains(position: Vec3, read: BlockReader, matches: (id: number) => boolean, useShape = false): boolean {
  const [min, max] = bodyBounds(position)
  for (let y = Math.floor(min[1] + EPSILON); y <= Math.floor(max[1] - EPSILON); y++) {
    for (let z = Math.floor(min[2] + EPSILON); z <= Math.floor(max[2] - EPSILON); z++) {
      for (let x = Math.floor(min[0] + EPSILON); x <= Math.floor(max[0] - EPSILON); x++) {
        const id = read(x, y, z)
        if (!matches(id)) continue
        const cell: Vec3 = [x, y, z]
        if (!useShape || solidOverlapsCell(id, cell, min, max, read)) return true
      }
    }
  }
  return false
}

export const bodyClear = (position: Vec3, read: BlockReader) => !bodyContains(position, read, isSolid, true)
export const bodyInLava = (position: Vec3, read: BlockReader) => bodyContains(position, read, isLava, true)

export class PlayerController {
  travel = { walk: 0, climb: 0, swim: 0 }
  flying = false
  grounded = false
  swimming = false
  private glider?: GliderFlight
  private air = stillAir
  private speed = 0
  private vertical = 0
  private east = 0
  private south = 0
  private stairRise = 0
  private readonly presentation = new PlayerPresentation()
  private readonly knock = new Knockback()
  private jumpBase?: number
  private climb?: Climb
  private ladder?: number
  private obstruction?: (position: Vec3) => boolean
  private readonly clear = (position: Vec3) => !this.obstruction?.(position) && bodyClear(position, this.read)

  constructor(
    public pose: Pose,
    private readonly read: BlockReader,
    private readonly submerged = (x: number, y: number, z: number) =>
      read(Math.floor(x), Math.floor(y), Math.floor(z)) === Block.Water,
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
    this.pose.yaw = (this.pose.yaw - dx * sensitivity) % (Math.PI * 2)
    this.pose.pitch = Math.max(-1.55, Math.min(1.55, this.pose.pitch - dy * sensitivity))
  }

  get walkingSpeed() { return this.grounded && !this.flying && !this.swimming ? this.speed : 0 }
  get gliding() { return this.glider !== undefined }
  get glidePose() { return this.glider?.pose }
  get glideSpeed() { return this.glider?.speed ?? 0 }
  get flightReadout() {
    return this.glider ? { air: this.air, vertical: this.vertical, groundSpeed: this.speed } : undefined
  }

  toggleGlider(): 'opened' | 'closed' | 'unavailable' {
    if (this.glider) {
      this.foldGlider()
      return 'closed'
    }
    const [x, y, z] = this.pose.position
    if (this.swimming || this.grounded || this.climb || this.ladder !== undefined ||
      this.submerged(x, y + .1, z) || !this.clear([x, y - 1.25, z]) ||
      !this.clear([x, y + .8, z])) return 'unavailable'
    this.glider = new GliderFlight(this.pose.yaw, Math.max(this.speed, -this.vertical * .52))
    this.flying = false
    this.vertical = Math.min(-1.5, Math.max(-6.5, this.vertical))
    this.climb = this.jumpBase = undefined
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

  /** Throw the player with the velocity `impulse` of a blast: up at once and sideways until friction stops them. */
  push([east, up, south]: Vec3) {
    this.foldGlider()
    this.climb = this.jumpBase = undefined
    this.ladder = undefined
    this.knock.push(east, south)
    if (up > 0) {
      this.vertical = Math.max(this.vertical, up)
      this.grounded = false
    }
  }

  teleport(pose: Pose) {
    this.knock.reset()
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
    this.stairRise = 0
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
    this.presentation.advance(before, this.pose.position[1] - before[1], this.stairRise, motion, dt)
    return moved
  }

  private advance(input: Movement, dt: number, air: FlightAir): number {
    const { position, yaw } = this.pose
    const [x, y, z] = position
    const wasSwimming = this.swimming
    this.swimming = this.submerged(x, y + .1, z)
    if (this.flying || this.swimming) this.foldGlider()
    if (this.glider) return this.advanceGlider(this.glider, input, dt, air)
    if (this.flying || this.swimming) this.jumpBase = this.climb = undefined
    if (this.climb) return this.advanceClimb(dt)
    const speed = this.flying ? (input.fast ? 15 : 8)
      : (this.swimming ? (input.fast ? 3.7 : 2.6) : input.fast ? 7.5 : 4.7) * this.pace
    const length = Math.max(1, Math.hypot(input.forward, input.strafe))
    const forward = input.forward * speed / length
    const strafe = input.strafe * speed / length
    const east = strafe * Math.cos(yaw) - forward * Math.sin(yaw)
    const south = -forward * Math.cos(yaw) - strafe * Math.sin(yaw)
    const ladder = this.flying ? undefined : ladderContact(position, this.read)
    const grip = ladder === undefined ? undefined : ladderVelocity(ladder, yaw, input, east, south, this.ladder === ladder)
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
      if (this.grounded) this.jumpBase = input.jump ? y : undefined
      if (input.jump && (this.grounded || wasSwimming)) this.vertical = wasSwimming ? 7.65 : JUMP_SPEED
      this.vertical = Math.max(-24, this.vertical - 23 * dt)
    }

    const stepUp = this.grounded && this.vertical < 0 && !this.flying && !this.swimming
    const response = this.flying || this.swimming ? .085 : forward || strafe ? .048 : .031
    const weight = -Math.expm1(-dt / response)
    this.east += (east - this.east) * weight
    this.south += (south - this.south) * weight
    const [knockEast, knockSouth] = this.knock.step(dt, this.grounded)
    this.move(0, this.east * dt + knockEast, stepUp)
    this.move(2, this.south * dt + knockSouth, stepUp)
    const moved = Math.hypot(position[0] - x, position[2] - z)
    let collided = this.move(1, this.vertical * dt)
    if (stepUp && moved > EPSILON && !collided) collided = this.settleStep(y)
    this.grounded = collided && this.vertical < 0
    if (collided) this.vertical = 0
    return moved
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

  /** Sweep one axis in substeps and settle against the first obstruction. */
  private move(axis: number, amount: number, stepUp = false) {
    const count = Math.ceil(Math.abs(amount) / .18)
    const position = this.pose.position
    for (let step = 0; step < count; step++) {
      const start = position[axis]
      const increment = amount / count
      position[axis] += increment
      if (this.clear(position)) continue
      if (stepUp && this.stepOver(axis, start)) continue
      let clear = 0
      let blocked = 1
      for (let search = 0; search < 9; search++) {
        const middle = (clear + blocked) / 2
        position[axis] = start + increment * middle
        if (this.clear(position)) clear = middle
        else blocked = middle
      }
      position[axis] = start + increment * clear
      return true
    }
    return false
  }

  private stepOver(axis: number, start: number) {
    const position = this.pose.position
    const end = position[axis]
    const height = position[1]
    position[axis] = start
    position[1] = height + STEP_UP
    const clearance = this.clear(position)
    position[axis] = end
    if (clearance && this.clear(position)) {
      this.move(1, -STEP_UP)
      this.stairRise += position[1] - height
      return true
    }
    position[1] = height
    return false
  }

  /** Keep contact with the next tread while leaving deeper drops to gravity. */
  private settleStep(floor: number) {
    const { position } = this.pose
    const falling = position[1]
    const tread = floor - STEP_UP
    if (tread < falling && this.move(1, tread - falling)) {
      this.stairRise += position[1] - floor
      return true
    }
    position[1] = falling
    return false
  }
}
