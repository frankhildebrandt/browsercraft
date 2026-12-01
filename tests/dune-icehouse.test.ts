import { expect, test } from 'vitest'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { PlayerController } from '../src/game/player'
import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import icehouse from '../src/world/prefabs/island/definitions/expeditions/dune-icehouse'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { World } from '../src/world/world'

test('the icehouse keeps a clear stair, a furnished cellar and four charged molds through every quarter turn', () => {
  expect(islandPrefabCatalog.regionalFor('wueste')).toContain(icehouse)
  const variants = new Set(), courts = new Set()
  for (let i = 0; i < 32; i++) {
    const site = new IslandPrefab(icehouse, [12, 45, -8], i, prefabPalette('wueste', icehouse, i), () => 44, undefined, i % 4)
    const cell = (x: number, y: number, z: number) => site.writtenBlock(site.world(x, y, z))
    variants.add(site.configuration.get('Kuppelprofil'))
    courts.add(site.configuration.get('Gefrierbecken'))
    expect(site.accessPoints.length).toBe(1)
    expect(site.chests.length).toBe(1)
    expect(site.workspots.length).toBeGreaterThan(0)
    expect(cell(0, -1, -6)).toBe(Block.RimeLens)
    for (const [x, z] of [[-1, -6], [1, -6], [0, -7], [0, -5]]) expect(cell(x, -2, z)).toBe(Block.FilledIceMold)
    for (let z = -2; z <= 3; z++) {
      const floor = Math.min(0, Math.max(-3, z - 2))
      for (const x of [-1, 0, 1]) {
        expect(cell(x, floor, z)).toBeDefined()
        for (const h of [1, 2]) expect(cell(x, floor + h, z) ?? Block.Air).toBe(Block.Air)
      }
    }
  }
  expect(variants.size).toBe(2)
  expect(courts.size).toBe(3)
})

test.each([7, 21])('a visitor walks from the marked approach down to the stocked chamber and back on seed %i', index => {
  const world = new World('icehouse', `wueste:Vier Krüge ${index}~reich`, [], undefined, true, undefined, 768, 'oval')
  const site = world.terrain.prefabs.find(p => p.design === icehouse)!
  expect(site.configuration.has('Zugang')).toBe(true)
  for (let z = chunkOf(site.minZ - 1); z <= chunkOf(site.maxZ + 1); z++) {
    for (let x = chunkOf(site.minX - 1); x <= chunkOf(site.maxX + 1); x++) {
      world.acceptData(x, z, world.request(x, z).revision, world.terrain.generate(x, z))
    }
  }
  const [x, y, z] = site.accessPoints[0].at
  const player = new PlayerController({ position: [x + .5, y + 1, z + .5], yaw: 0, pitch: 0 }, world.read)
  function walk([tx, ty, tz]: Vec3) {
    const [px, , pz] = player.pose.position
    player.pose.yaw = Math.atan2(px - tx - .5, pz - tz - .5)
    const arrived = () => Math.hypot(player.pose.position[0] - tx - .5, player.pose.position[2] - tz - .5) < .24
    for (let i = 0; i < 360 && !arrived(); i++) {
      player.step({ forward: .85, strafe: 0, jump: false, fast: false, descend: false }, SIMULATION_STEP)
    }
    expect(arrived(), `blocked at ${player.pose.position}, walking to ${[tx, ty, tz]}`).toBe(true)
    expect(Math.abs(player.pose.position[1] - ty - 1)).toBeLessThan(.2)
    player.stopHorizontal()
  }
  const doorstep = site.world(0, 0, site.width - 4)
  walk(doorstep)
  walk(site.world(0, -3, -3))
  walk(site.world(2, -3, -4))
  walk(site.world(2, -3, -8))
  expect(world.chests.hasItems(site.chests[0].at)).toBe(true)
  walk(site.world(2, -3, -4))
  walk(site.world(0, -3, -3))
  walk(doorstep)
})
