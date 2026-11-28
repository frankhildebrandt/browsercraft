import { hashAt } from '../../world/noise'
import type { BlockReader, Vec3 } from '../../world/grid'
import type { NpcChore, NpcWorkspot } from './npc-chores'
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
/** Share of daytime plans that lead to a work spot rather than a stroll. */
const WORK_SHARE = .6
const MIN_SHIFT = 9
const SHIFT_SPREAD = 14

/** Yaw that turns a figure at `from` to look at `to`, in the convention of player poses. */
export function headingTo(from: Vec3, to: Vec3) {
  return Math.atan2(from[0] - to[0], from[2] - to[2])
}

const near = (a: Vec3, b: Vec3, reach: number) =>
  Math.hypot(a[0] - b[0], a[2] - b[2]) < reach && Math.abs(a[1] - b[1]) < 1.8

const sameStand = (a: Vec3, b: Vec3) => a.every((value, axis) => Math.abs(value - b[axis]) < .01)

/**
 * The movement of one NPC: it idles, strolls along walkable stands around its home or walks to one of its work spots
 * and works there for a while, steps up and down one block at a time, stops for players in its way or talking to it
 * and returns home at night. Every choice derives from `seed`.
 */
export class NpcWalker {
  readonly position: Vec3
  yaw: number
  motion: NpcMotion = 'Idle'
  /** What the NPC is working at while it stands at a work spot. */
  chore?: NpcChore
  private task?: NpcWorkspot
  /** The work spot of the current shift, resumed after the NPC turned to a player. */
  private shift?: NpcWorkspot
  private path: Vec3[] = []
  private stand: Vec3
  private pause: number
  private waited = 0
  private plans = 0

  constructor(readonly home: Vec3, readonly radius: number, private readonly seed: number, yaw = 0,
    private readonly workspots: readonly NpcWorkspot[] = []) {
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
    if (this.shift && !this.chore) this.work(this.shift, false)
    this.pause -= dt
    if (this.pause <= 0) this.plan(surroundings)
  }

  /**
   * Return to the home stand at once, after the current one became unsafe or a blast startled the NPC; it freezes
   * instead while the home is unsafe too.
   */
  returnHome(read: BlockReader) {
    this.motion = 'Idle'
    this.chore = this.task = this.shift = undefined
    if (!safeStand(read, this.home)) return
    this.position.splice(0, 3, ...this.home)
    this.stand = [...this.home]
    this.path = []
    this.pause = 2
  }

  /** Stand still and face `target`, keeping the planned way for later. */
  private attend(target: Vec3) {
    this.motion = 'Idle'
    this.chore = undefined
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
    if (this.path.length) return
    if (this.task) this.work(this.task)
    else this.pause = 2 + this.roll(4) * 5
  }

  /** Face the work of `spot` and keep at it, for a new shift unless `fresh` is false. */
  private work(spot: NpcWorkspot, fresh = true) {
    this.task = undefined
    this.shift = spot
    this.motion = 'Idle'
    this.chore = spot.chore
    this.yaw = headingTo(this.position, spot.face)
    if (fresh) this.pause = MIN_SHIFT + this.roll(7) * SHIFT_SPREAD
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
    this.task = undefined
    this.path = [this.stand]
    this.pause = 1
  }

  /** Choose the next way: home at night, otherwise mostly a work spot and sometimes a random stand around the home. */
  private plan({ read, night }: NpcSurroundings) {
    this.plans++
    this.chore = this.shift = undefined
    this.pause = 2 + this.roll(2) * 5
    const area = { center: this.home, radius: this.radius }
    if (!night) {
      if (this.goToWork(read)) return
      this.path = wanderPath(read, this.stand, area, this.roll(3), Math.min(MIN_WANDER, this.radius)) ?? []
      return
    }
    if (this.stand.every((value, axis) => value === this.home[axis])) return
    const way = findPath(read, this.stand, this.home, area)
    if (way) this.path = way
    else this.returnHome(read)
  }

  /** Head for a work spot drawn by the seed, or start working at once when already standing on it. */
  private goToWork(read: BlockReader) {
    if (!this.workspots.length || this.roll(5) >= WORK_SHARE) return false
    const spot = this.workspots[Math.floor(this.roll(6) * this.workspots.length)]
    if (sameStand(this.stand, spot.stand)) {
      this.work(spot)
      return true
    }
    const way = findPath(read, this.stand, spot.stand, { center: this.home, radius: this.radius })
    if (!way?.length) return false
    this.path = way
    this.task = spot
    return true
  }

  private roll(tag: number) { return hashAt(this.plans, tag, 17, this.seed) }
}
