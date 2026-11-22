import { Block, isSolid } from '../world/blocks'
import type { BlockReader, Vec3 } from '../world/grid'

export const EYE = 1.62
export const BODY_HEIGHT = 1.78
const RADIUS = .3
const EPSILON = 1e-5

export interface Pose { position: Vec3; yaw: number; pitch: number }
export interface Movement { forward: number; strafe: number; jump: boolean; descend: boolean; fast: boolean }

function bounds([x, y, z]: Vec3): [Vec3, Vec3] {
  return [[x - RADIUS, y, z - RADIUS], [x + RADIUS, y + BODY_HEIGHT, z + RADIUS]]
}

export function bodyIntersects(position: Vec3, cell: Vec3): boolean {
  const [min, max] = bounds(position)
  return cell.every((value, axis) => max[axis] > value + EPSILON && min[axis] < value + 1 - EPSILON)
}

export function bodyClear(position: Vec3, read: BlockReader): boolean {
  const [min, max] = bounds(position)
  for (let y = Math.floor(min[1] + EPSILON); y <= Math.floor(max[1] - EPSILON); y++) {
    for (let z = Math.floor(min[2] + EPSILON); z <= Math.floor(max[2] - EPSILON); z++) {
      for (let x = Math.floor(min[0] + EPSILON); x <= Math.floor(max[0] - EPSILON); x++) {
        if (isSolid(read(x, y, z))) return false
      }
    }
  }
  return true
}

export class PlayerController {
  flying = false
  grounded = false
  swimming = false
  private vertical = 0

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
  }

  step(input: Movement, dt: number): number {
    const { position, yaw } = this.pose
    const [x, y, z] = position
    const wasSwimming = this.swimming
    this.swimming = this.submerged(x, y + .1, z)
    const speed = this.flying ? (input.fast ? 15 : 8)
      : this.swimming ? (input.fast ? 3.7 : 2.6)
        : input.fast ? 7.5 : 4.7
    const length = Math.max(1, Math.hypot(input.forward, input.strafe))
    const forward = input.forward * speed / length
    const strafe = input.strafe * speed / length
    if (this.flying) this.vertical = (Number(input.jump) - Number(input.descend)) * speed
    else if (this.swimming) this.vertical = input.jump ? 3.8 : -.75
    else {
      if (input.jump && (this.grounded || wasSwimming)) this.vertical = 7.65
      this.vertical = Math.max(-24, this.vertical - 23 * dt)
    }

    this.move(0, (strafe * Math.cos(yaw) - forward * Math.sin(yaw)) * dt)
    this.move(2, (-forward * Math.cos(yaw) - strafe * Math.sin(yaw)) * dt)
    const collided = this.move(1, this.vertical * dt)
    this.grounded = collided && this.vertical < 0
    if (collided) this.vertical = 0
    return Math.hypot(position[0] - x, position[2] - z)
  }

  /** Sweep one axis in substeps and settle against the first obstruction. */
  private move(axis: number, amount: number) {
    const count = Math.ceil(Math.abs(amount) / .18)
    const position = this.pose.position
    for (let step = 0; step < count; step++) {
      const start = position[axis]
      const increment = amount / count
      position[axis] += increment
      if (bodyClear(position, this.read)) continue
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
}
