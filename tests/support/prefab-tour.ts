import { SIMULATION_STEP } from '../../src/game/island-simulation'
import { PlayerController } from '../../src/game/player'
import { Block } from '../../src/world/block-ids'
import type { Vec3 } from '../../src/world/grid'
import type { IslandPrefab } from '../../src/world/prefabs/island/island-prefab'

export const center = ([x, y, z]: Vec3): Vec3 => [x + .5, y, z + .5]

/** Read a lone prefab on flat ground `ground` blocks high, with stone below it and air above. */
export const prefabReader = (p: IslandPrefab, ground: number) =>
  (x: number, y: number, z: number) => p.writtenBlock([x, y, z]) ?? (y <= ground ? Block.Stone : Block.Air)

/**
 * Walk a player from `start` through local waypoints given as [x, feet, z] and return 'angekommen',
 * or the first waypoint it cannot reach with the position where it got stuck. `gravity` is the share of the island pull.
 */
export function tour(p: IslandPrefab, read: (x: number, y: number, z: number) => number, start: Vec3, stops: readonly Vec3[],
  gravity = 1) {
  const player = new PlayerController({ position: center(start), yaw: 0, pitch: 0 }, read, undefined, gravity)
  for (const [x, y, z] of stops) {
    const [tx, ty, tz] = center(p.world(x, y, z))
    const gap = () => Math.hypot(player.pose.position[0] - tx, player.pose.position[2] - tz)
    for (let tick = 0; tick < 480 && gap() > .2; tick++) {
      player.pose.yaw = Math.atan2(player.pose.position[0] - tx, player.pose.position[2] - tz)
      player.step({ forward: .8, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
    }
    player.stopHorizontal()
    if (gap() > .2 || Math.abs(player.pose.position[1] - ty) > .3) return `${[x, y, z]} bei ${player.pose.position.map(v => v.toFixed(2))}`
  }
  return 'angekommen'
}

/** The standing cell just above a prefab's single public access point. */
export function accessStart(p: IslandPrefab): Vec3 {
  const [{ at }] = p.accessPoints
  return [at[0], at[1] + 1, at[2]]
}
