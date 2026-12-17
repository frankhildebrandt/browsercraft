import { isSolid } from '../blocks/catalog'
import { Block } from '../world/block-ids'
import { UNKNOWN, type BlockReader, type Vec3 } from '../world/grid'
import { hashAt } from '../world/noise'
import { raycast } from '../world/raycast'
import { angleDifference } from 'slop3.js/animation/interpolation'
import { blendUnicornPose, grazingBounds, unicornPose, type GrazingPlace, type UnicornPose } from './unicorn-motion'

export const UNICORN_NOTICE_DISTANCE = 14
const COMFORT_DISTANCE = 2.7
const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n))
const toward = (from: number, to: number, step: number) => from + clamp(to - from, -step, step)

function clearSight(animal: Vec3, player: Vec3, read: BlockReader) {
  const eye: Vec3 = [animal[0], animal[1] + 1.8, animal[2]]
  const direction: Vec3 = [player[0] - eye[0], player[1] + 1.5 - eye[1], player[2] - eye[2]]
  return !raycast(eye, direction, (x, y, z) => {
    const id = read(x, y, z)
    return id === UNKNOWN ? Block.Stone : isSolid(id) ? id : Block.Air
  }, Math.hypot(...direction))
}

/** Resolve equal distances by position so peer iteration order cannot choose a different visitor. */
function visitor(animal: Vec3, players: readonly Vec3[], read?: BlockReader) {
  let nearest: Vec3 | undefined, best = UNICORN_NOTICE_DISTANCE ** 2
  for (const player of players) {
    if (Math.abs(player[1] - animal[1]) > 3.5) continue
    const d = (player[0] - animal[0]) ** 2 + (player[1] - animal[1]) ** 2 + (player[2] - animal[2]) ** 2
    if (d > best) continue
    if (d === best && nearest && (player[0] - nearest[0] || player[2] - nearest[2] || player[1] - nearest[1]) >= 0) continue
    if (read && !clearSight(animal, player, read)) continue
    nearest = player
    best = d
  }
  return nearest
}

/** A meeting point on the checked pasture, with room between the muzzle and the player. */
function meetingPoint(place: GrazingPlace, at: Vec3, target: Vec3): Vec3 {
  const dx = target[0] - at[0], dz = target[2] - at[2]
  const distance = Math.hypot(dx, dz)
  if (distance <= COMFORT_DISTANCE) return at
  const b = grazingBounds(place), part = 1 - COMFORT_DISTANCE / distance
  return [clamp(at[0] + part * dx, b.minX, b.maxX), at[1], clamp(at[2] + part * dz, b.minZ, b.maxZ)]
}

function onPasture([x, y, z]: Vec3, groundY: number, b: ReturnType<typeof grazingBounds>) {
  return y === groundY && x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ
}

/** Server-side memory of a single encounter. The roaming pose needs no simulation between visits. */
export class UnicornMind {
  private lastTime = -Infinity
  private nextScan = -Infinity
  private interestedUntil = 0
  private curiousAgain = -Infinity
  private target?: Vec3
  private active?: UnicornPose
  private rejoining?: { at: number; pose: UnicornPose }
  private speed = 0

  /** True until the animal has finished its visit and caught up with its free-roaming pose. */
  get engaged() { return this.active !== undefined }

  update(place: GrazingPlace, time: number, players: readonly Vec3[], read?: BlockReader): UnicornPose {
    const free = unicornPose(place, time)
    const b = grazingBounds(place)
    const position = this.active?.position
    if (time < this.lastTime || position && !onPasture(position, place.from[1], b)) {
      // A changed floor can leave the old feet over a hole. Restart on the verified route.
      this.active = this.rejoining = this.target = undefined
      this.nextScan = this.curiousAgain = time
      this.speed = 0
    } else if (this.rejoining && !onPasture(this.rejoining.pose.position, place.from[1], b)) {
      // The visible feet still have support. Continue from them instead of blending from the old edge.
      this.rejoining = undefined
    }
    const dt = Number.isFinite(this.lastTime) ? clamp(time - this.lastTime, 0, .35) : 0
    this.lastTime = time
    const current = this.active ?? free
    if (!players.length) this.target = undefined
    else if (time >= this.nextScan) {
      this.nextScan = time + .25
      if (this.target && time >= this.interestedUntil) {
        this.target = undefined
        this.curiousAgain = time + 13 + 6 * hashAt(1, Math.floor(time), 0, place.seed)
      }
      if (time >= this.curiousAgain) {
        const candidate = visitor(current.position, players, read)
        if (candidate && !this.target) this.interestedUntil = time + 9 + 4 * hashAt(0, Math.floor(time), 0, place.seed)
        this.target = candidate
      }
    }
    if (!this.target && !this.active) return free
    if (this.target) this.rejoining = undefined
    if (this.rejoining) {
      const t = clamp((time - this.rejoining.at) / .7, 0, 1)
      if (t >= 1) {
        this.active = this.rejoining = undefined
        this.speed = 0
        return free
      }
      return this.active = blendUnicornPose(this.rejoining.pose, free, t * t * (3 - 2 * t))
    }
    const at = current.position
    const goal = this.target ? meetingPoint(place, at, this.target) : free.position
    const dx = goal[0] - at[0], dz = goal[2] - at[2], distance = Math.hypot(dx, dz)
    const gaze = this.target && Math.hypot(this.target[0] - at[0], this.target[2] - at[2]) > .05
      ? Math.atan2(at[0] - this.target[0], at[2] - this.target[2]) : current.yaw
    const heading = distance > .05 ? Math.atan2(-dx, -dz) : this.target ? gaze : free.yaw
    const turn = angleDifference(current.yaw, heading), yaw = current.yaw + clamp(turn, -2.6 * dt, 2.6 * dt)
    const graze = toward(current.graze, 0, dt * 2)
    const alignment = clamp(1 - Math.abs(angleDifference(yaw, heading)) / .85, 0, 1)
    // Raise the head and turn before setting off; ease into a walk for the last few metres.
    const topSpeed = this.target ? 1.35 + 1.65 * clamp((distance - 1.8) / 3, 0, 1) : 3.3
    const wanted = Math.min(topSpeed, Math.sqrt(4 * distance)) * alignment * (1 - graze)
    this.speed = toward(this.speed, wanted, dt * 3.5)
    const step = Math.min(distance, this.speed * dt)
    const t = distance > 0 ? step / distance : 0
    const speed = dt > 0 ? step / dt : this.speed
    const gait = toward(current.gait, clamp((speed - 1.5) / 1.3, 0, 1), 3 * dt)
    const walking = Math.max(clamp(speed / 1.25, 0, 1), .2 * clamp(Math.abs(turn), 0, 1))
    const pose: UnicornPose = {
      position: [at[0] + dx * t, at[1], at[2] + dz * t], yaw,
      walk: toward(current.walk, walking, 3 * dt), gait, graze,
      lookYaw: toward(current.lookYaw, this.target ? clamp(angleDifference(yaw, gaze), -.6, .6) : 0, dt * 2.8),
      stride: current.stride + step * 2 * Math.PI / (1.65 + .6 * gait),
    }
    if (!this.target && distance - step < .08) this.rejoining = { at: time, pose }
    return this.active = pose
  }
}
