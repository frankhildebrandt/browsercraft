import { expect } from 'vitest'
import { SIMULATION_STEP } from '../../src/game/island-simulation'
import { bodyClear, PlayerController } from '../../src/game/player'
import { architectureDirections } from '../../src/world/architecture-blocks'
import { Block } from '../../src/world/block-ids'
import type { BlockReader, Vec3 } from '../../src/world/grid'
import type { IslandPrefab } from '../../src/world/prefabs/island/island-prefab'
import type { PrefabDesign } from '../../src/world/prefabs/island/prefab-design'

const forward = { forward: 1, strafe: 0, jump: false, descend: false, fast: false }

/** Follow the direction of the actual rungs from the foot of each ladder to its last handhold. */
function climbLadders(site: IslandPrefab, read: BlockReader) {
  let flights = 0
  for (const [[x, y, z], block] of site.overview()) {
    if (block < Block.OakLadder || block >= Block.IronLadder || read(x, y - 1, z) === block) continue
    const [dx, dz] = architectureDirections[block % 4]
    const position: Vec3 = [x + .5, y, z + .5]
    const player = new PlayerController({ position, yaw: Math.atan2(-dx, -dz), pitch: 0 }, read)
    let top = y
    while (read(x, top, z) === block) top++
    expect(bodyClear(position, read), site.design.name).toBe(true)
    for (let t = 0; t < 300 && player.pose.position[1] < top - .04; t++) player.step(forward, SIMULATION_STEP)
    expect(player.pose.position[1], site.design.name).toBeGreaterThanOrEqual(top - .04)
    flights++
  }
  expect(flights, site.design.name).toBeGreaterThan(0)
}

/** Hold depth in the middle of the arch, including when a second gate spans the channel. */
function swimReef(site: IslandPrefab, read: BlockReader) {
  const [x, y, z] = site.world(0, 1.05, site.length + 1)
  const [tx, , tz] = site.world(0, 1, -site.length - 1)
  const player = new PlayerController({ position: [x + .5, y, z + .5], yaw: Math.atan2(x - tx, z - tz), pitch: 0 }, read)
  const gap = () => Math.hypot(player.pose.position[0] - tx - .5, player.pose.position[2] - tz - .5)
  for (let t = 0; t < 420 && gap() > .2; t++) {
    player.step({ ...forward, jump: player.pose.position[1] < y }, SIMULATION_STEP)
  }
  expect(gap(), site.design.name).toBeLessThan(.25)
}

export function hasPrefabRoute(d: PrefabDesign) {
  if (d.id === 'refuge-5' || d.id === 'refuge-8') return true
  return d.family === 'regional' &&
    (d.id.endsWith('-lookout') || d.id.endsWith('-span') || d.site === 'shallows' || d.site === 'reef')
}

export function followPrefabRoute(site: IslandPrefab, read: BlockReader) {
  if (site.design.site === 'reef') swimReef(site, read)
  else climbLadders(site, read)
}
