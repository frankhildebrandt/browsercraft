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

export const EYE = 1.62
export const BODY_HEIGHT = 1.78
const RADIUS = .3
const EPSILON = 1e-5
const STEP_UP = .51
const JUMP_SPEED = 7.17

export interface Pose { position: Vec3; yaw: number; pitch: number }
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
  flying = false
  grounded = false
  swimming = false
  private vertical = 0
  private jumpBase?: number
  private climb?: Climb
  private ladder?: number
  private readonly clear = (position: Vec3) => bodyClear(position, this.read)

  constructor(
    public pose: Pose,
    private readonly read: BlockReader,
    private readonly submerged = (x: number, y: number, z: number) =>
      read(Math.floor(x), Math.floor(y), Math.floor(z)) === Block.Water,
  ) {}

  get eye(): Vec3 {
    const [x, y, z] = this.pose.position
    return [x, y + EYE, z]
  }

  get direction(): Vec3 {
    const { yaw, pitch } = this.pose
    return [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)]
  }

  look(dx: number, dy: number, sensitivity: number) {
    this.pose.yaw = (this.pose.yaw - dx * sensitivity) % (Math.PI * 2)
    this.pose.pitch = Math.max(-1.55, Math.min(1.55, this.pose.pitch - dy * sensitivity))
  }

  teleport(pose: Pose) {
    this.pose = pose
    this.flying = false
    this.grounded = false
    this.vertical = 0
    this.jumpBase = this.climb = undefined
    this.ladder = undefined
  }

  step(input: Movement, dt: number): number {
    const { position, yaw } = this.pose
    const [x, y, z] = position
    const wasSwimming = this.swimming
    this.swimming = this.submerged(x, y + .1, z)
    if (this.flying || this.swimming) this.jumpBase = this.climb = undefined
    if (this.climb) return this.advanceClimb(dt)
    const speed = this.flying ? (input.fast ? 15 : 8)
      : this.swimming ? (input.fast ? 3.7 : 2.6)
        : input.fast ? 7.5 : 4.7
    const length = Math.max(1, Math.hypot(input.forward, input.strafe))
    const forward = input.forward * speed / length
    const strafe = input.strafe * speed / length
    const east = strafe * Math.cos(yaw) - forward * Math.sin(yaw)
    const south = -forward * Math.cos(yaw) - strafe * Math.sin(yaw)
    const ladder = this.flying ? undefined : ladderContact(position, this.read)
    const grip = ladder === undefined ? undefined : ladderVelocity(ladder, yaw, input, east, south, this.ladder === ladder)
    this.ladder = grip ? ladder : undefined
    if (grip) {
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
    this.move(0, east * dt, stepUp)
    this.move(2, south * dt, stepUp)
    const collided = this.move(1, this.vertical * dt)
    this.grounded = collided && this.vertical < 0
    if (collided) this.vertical = 0
    return Math.hypot(position[0] - x, position[2] - z)
  }

  private advanceClimb(dt: number) {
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
      if (bodyClear(position, this.read)) continue
      if (stepUp && this.stepOver(axis, start)) continue
      let clear = 0
      let blocked = 1
      for (let search = 0; search < 9; search++) {
        const middle = (clear + blocked) / 2
        position[axis] = start + increment * middle
        if (bodyClear(position, this.read)) clear = middle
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
    const clearance = bodyClear(position, this.read)
    position[axis] = end
    if (clearance && bodyClear(position, this.read)) {
      this.move(1, -STEP_UP)
      return true
    }
    position[1] = height
    return false
  }
}
