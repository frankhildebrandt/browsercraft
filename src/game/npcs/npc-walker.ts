import { hashAt } from '../../world/noise'
import type { BlockReader, Vec3 } from '../../world/grid'
import { safeStand } from './npc-ground'
import { findPath, wanderPath } from './npc-path'

export type NpcMotion = 'Idle' | 'Walk'

/** What an NPC perceives during one step of its behaviour. */
export interface NpcSurroundings {
  readonly read: BlockReader
  readonly night: boolean
  /** Feet positions of bodies the NPC must not walk into: players and other NPCs. */
  readonly obstacles: readonly Vec3[]
  /** Feet position of a close player the NPC stops for and turns to. */
  readonly attention?: Vec3
}

/** Strolling speed in blocks per second, well below a walking player. */
export const NPC_WALK_SPEED = 2.2
const PERSONAL_SPACE = .9
const PATIENCE = 3
const MIN_WANDER = 3

/** Yaw that turns a figure at `from` to look at `to`, in the convention of player poses. */
export function headingTo(from: Vec3, to: Vec3) {
  return Math.atan2(from[0] - to[0], from[2] - to[2])
}

const near = (a: Vec3, b: Vec3, reach: number) =>
  Math.hypot(a[0] - b[0], a[2] - b[2]) < reach && Math.abs(a[1] - b[1]) < 1.8

/**
 * The movement of one NPC: it idles, strolls along walkable stands around its home, steps up and down one block at a
 * time, stops for players in its way or talking to it and returns home at night. Every choice derives from `seed`.
 */
export class NpcWalker {
  readonly position: Vec3
  yaw: number
  motion: NpcMotion = 'Idle'
  private path: Vec3[] = []
  private stand: Vec3
  private pause: number
  private waited = 0
  private plans = 0

  constructor(readonly home: Vec3, readonly radius: number, private readonly seed: number, yaw = 0) {
    this.position = [...home]
    this.stand = [...home]
    this.yaw = yaw
    this.pause = this.roll(1) * 3
  }

  /** The waypoint the NPC is currently heading for. */
  get nextStop(): Vec3 | undefined { return this.path[0] }

  /** Advance the behaviour by `dt` seconds. */
  step(dt: number, surroundings: NpcSurroundings) {
    const { read, attention } = surroundings
    if (!safeStand(read, this.stand)) return this.returnHome(read)
    if (attention) return this.attend(attention)
    if (this.path.length) return this.walk(dt, surroundings)
    this.motion = 'Idle'
    this.pause -= dt
    if (this.pause <= 0) this.plan(surroundings)
  }

  /**
   * Return to the home stand at once, after the current one became unsafe or a blast startled the NPC; it freezes
   * instead while the home is unsafe too.
   */
  returnHome(read: BlockReader) {
    this.motion = 'Idle'
    if (!safeStand(read, this.home)) return
    this.position.splice(0, 3, ...this.home)
    this.stand = [...this.home]
    this.path = []
    this.pause = 2
  }

  /** Stand still and face `target`, keeping the planned way for later. */
  private attend(target: Vec3) {
    this.motion = 'Idle'
    if (Math.hypot(target[0] - this.position[0], target[2] - this.position[2]) > .05) this.yaw = headingTo(this.position, target)
  }

  private walk(dt: number, { read, obstacles }: NpcSurroundings) {
    const next = this.path[0]
    if (obstacles.some(obstacle => near(obstacle, next, PERSONAL_SPACE))) return this.wait(dt)
    if (!safeStand(read, next)) return this.retreat()
    this.waited = 0
    this.motion = 'Walk'
    const offset = next.map((value, axis) => value - this.position[axis])
    const distance = Math.hypot(...offset)
    if (Math.hypot(offset[0], offset[2]) > .01) this.yaw = headingTo(this.position, next)
    const stride = NPC_WALK_SPEED * dt
    if (stride < distance) {
      for (let axis = 0; axis < 3; axis++) this.position[axis] += offset[axis] * stride / distance
      return
    }
    this.arrive(next)
  }

  private arrive(stop: Vec3) {
    this.position.splice(0, 3, ...stop)
    this.stand = stop
    this.path.shift()
    if (!this.path.length) this.pause = 2 + this.roll(4) * 5
  }

  /** Hold still in front of an obstacle and give the way up after a while. */
  private wait(dt: number) {
    this.motion = 'Idle'
    this.waited += dt
    if (this.waited > PATIENCE) this.retreat()
  }

  /** Abandon the planned way and step back onto the last stand. */
  private retreat() {
    this.waited = 0
    this.path = [this.stand]
    this.pause = 1
  }

  /** Choose the next way: home at night, otherwise a random reachable stand around the home. */
  private plan({ read, night }: NpcSurroundings) {
    this.plans++
    this.pause = 2 + this.roll(2) * 5
    const area = { center: this.home, radius: this.radius }
    if (!night) {
      this.path = wanderPath(read, this.stand, area, this.roll(3), Math.min(MIN_WANDER, this.radius)) ?? []
      return
    }
    if (this.stand.every((value, axis) => value === this.home[axis])) return
    const way = findPath(read, this.stand, this.home, area)
    if (way) this.path = way
    else this.returnHome(read)
  }

  private roll(tag: number) { return hashAt(this.plans, tag, 17, this.seed) }
}
