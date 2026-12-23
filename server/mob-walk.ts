import { blocks } from '../src/blocks/catalog'
import { findStand, standHeight } from '../src/game/npcs/npc-ground'
import { findPath } from '../src/game/npcs/npc-path'
import type { BlockReader, Vec3 } from '../src/world/grid'
import { heading, horizontal } from './mob-body'
import type { Mob } from './mob-body'

/** Columns around a mob a detour may lead through. */
const PATH_RADIUS = 14
/** Bodies wider than this need room beyond the column they stand in. */
const WIDE_BODY = .9

/** Moves the mobs of an island over its ground: straight ahead, around obstacles, apart from each other and in a charge. */
export class MobWalk {
  constructor(private readonly read: BlockReader) {}

  /** Whether a body of `radius` and `height` has room at `feet`, also beyond the column it stands in. */
  fits(radius: number, height: number, feet: Vec3) { return radius <= WIDE_BODY || this.roomy(radius, height, feet) }

  /** Feet height of `mob` in the column of (`x`, `z`) within a step of `nearY`, with room for a wide body. */
  private stand(mob: Mob, x: number, z: number, nearY: number) {
    const feet = standHeight(this.read, Math.floor(x), Math.floor(z), nearY, 1.01)
    return feet !== undefined && this.fits(mob.body.radius, mob.body.height, [x, feet, z]) ? feet : undefined
  }

  /** Walk `reach` blocks along the planned detour of `mob`. */
  follow(mob: Mob, reach: number) {
    while (reach > 0 && mob.path?.length) {
      const [x, , z] = mob.position, [wx, wy, wz] = mob.path[0]
      const distance = Math.hypot(wx - x, wz - z)
      if (distance > .01) mob.yaw = heading(mob.position, mob.path[0])
      if (distance <= reach) {
        mob.position = [wx, wy, wz]
        mob.path.shift()
        reach -= distance
      } else {
        const nx = x + (wx - x) / distance * reach, nz = z + (wz - z) / distance * reach
        mob.position = [nx, standHeight(this.read, Math.floor(nx), Math.floor(nz), wy, 1.01) ?? wy, nz]
        reach = 0
      }
    }
    if (!mob.path?.length) mob.path = undefined
  }

  /**
   * Move `mob` towards `goal` at `speed`: straight ahead where the ground allows it, else along a detour that is
   * searched at most once a second. Returns whether it got closer.
   */
  advance(mob: Mob, goal: Vec3, speed: number, step: number, now: number): boolean {
    const reach = speed * step
    if (reach <= 0) return false
    if (mob.path?.length) {
      const end = mob.path[mob.path.length - 1]
      if (horizontal(end, goal) <= 3) {
        this.follow(mob, reach)
        return true
      }
      mob.path = undefined
    }
    const [x, y, z] = mob.position
    const distance = horizontal(mob.position, goal)
    if (distance < .05) return true
    const stride = Math.min(reach, distance)
    const nx = x + (goal[0] - x) / distance * stride, nz = z + (goal[2] - z) / distance * stride
    const feet = this.stand(mob, nx, nz, y)
    if (feet !== undefined) {
      mob.yaw = heading(mob.position, goal)
      mob.position = [nx, feet, nz]
      return true
    }
    if (now < mob.pathAt) return false
    mob.pathAt = now + 1
    const { read } = this
    const from = findStand(read, mob.position, 1, 1), to = findStand(read, goal, 2, 2)
    mob.path = from && to ? findPath(read, from, to, { center: mob.position, radius: PATH_RADIUS }) : undefined
    return false
  }

  /** Nudge fighting mobs that stand inside each other apart, so a pack surrounds its target. */
  separate(mobs: Iterable<Mob>) {
    const fighting = [...mobs].filter(mob => mob.state === 'fight' && !mob.cast)
    for (let first = 0; first < fighting.length; first++) {
      for (let second = first + 1; second < fighting.length; second++) {
        const a = fighting[first], b = fighting[second]
        const space = (a.body.radius + b.body.radius) * .85
        const dx = b.position[0] - a.position[0], dz = b.position[2] - a.position[2]
        const distance = Math.hypot(dx, dz)
        if (distance >= space || Math.abs(a.position[1] - b.position[1]) > 2) continue
        const push = Math.min(.12, (space - distance) / 2)
        const [ux, uz] = distance > .01 ? [dx / distance, dz / distance] : [Math.cos(a.id), Math.sin(a.id)]
        this.shift(a, -ux * push, -uz * push)
        this.shift(b, ux * push, uz * push)
      }
    }
  }

  private shift(mob: Mob, dx: number, dz: number) {
    const [x, y, z] = mob.position
    const feet = this.stand(mob, x + dx, z + dz, y)
    if (feet !== undefined) mob.position = [x + dx, feet, z + dz]
  }

  /** Carry a charging mob to the edge of the place it hits, as far as the ground lets it run. */
  dash(mob: Mob, center: Vec3) {
    const [x, , z] = mob.position
    const distance = horizontal(mob.position, center)
    const reach = distance - mob.body.radius - 1
    let at = mob.position
    for (let run = .5; run <= reach; run += .5) {
      const nx = x + (center[0] - x) / distance * run, nz = z + (center[2] - z) / distance * run
      const feet = this.stand(mob, nx, nz, at[1])
      if (feet === undefined) break
      at = [nx, feet, nz]
    }
    mob.position = at
    mob.path = undefined
  }

  /** Whether a wide body standing at `feet` is clear of blocks above knee height all around. */
  private roomy(radius: number, height: number, [x, y, z]: Vec3) {
    for (let angle = 0; angle < 8; angle++) {
      const px = Math.floor(x + Math.cos(angle * Math.PI / 4) * radius * .85), pz = Math.floor(z + Math.sin(angle * Math.PI / 4) * radius * .85)
      for (const lift of [1.4, height * .5, height * .9]) {
        if (lift >= 1.4 && blocks[this.read(px, Math.floor(y + lift), pz)]?.solid) return false
      }
    }
    return true
  }
}
