import { expect, test } from 'vitest'
import { PlayerController, bodyClear } from '../src/game/player'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import kettleInn from '../src/world/prefabs/island/definitions/expeditions/kettle-inn'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { World } from '../src/world/world'

const center = ([x, y, z]: Vec3): Vec3 => [x + .5, y, z + .5]

/** Walk a player through local waypoints given as [x, feet, z] and report the first one it cannot reach. */
function tour(p: IslandPrefab, read: (x: number, y: number, z: number) => number, start: Vec3, stops: readonly Vec3[]) {
  const player = new PlayerController({ position: center(start), yaw: 0, pitch: 0 }, read)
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

test('every seed of the Kupferkessel inn can be walked from the approach through taproom, chamber and gallery', () => {
  expect(islandPrefabCatalog.regionalFor('herbstwald')).toContain(kettleInn)
  const seen = new Map<string, Set<string | number>>()
  for (let seed = 0; seed < 24; seed++) {
    for (const drop of [1, 4]) {
      const ground = 60 - drop
      const p = new IslandPrefab(kettleInn, [4, 60, -9], seed, prefabPalette('herbstwald', kettleInn, seed), () => ground,
        undefined, seed % 4)
      for (const [key, value] of p.configuration) seen.set(key, (seen.get(key) ?? new Set()).add(value))
      expect(p.accessPoints).toHaveLength(1)
      expect(p.chests).toHaveLength(1)
      expect(p.workspots.length).toBeGreaterThanOrEqual(2)
      const read = (x: number, y: number, z: number) => p.writtenBlock([x, y, z]) ?? (y <= ground ? Block.Stone : Block.Air)
      const [{ at }] = p.accessPoints
      const start: Vec3 = [at[0], at[1] + 1, at[2]]
      expect(bodyClear(center(start), read)).toBe(true)
      const route: Vec3[] = [[0, 1, 11], [0, 1, 5], [0, 1, 0], [0, 1, -2], [-5, 6, -2], [-5, 6, 0], [0, 6, 0], [2, 6, 0],
        [7, 6, 1], [9, 6, 1], [15, 6, 1], [15, 6, -1], [15, 6, 2], [17, 6, 2], [23, 1, 2], [20, 1, 8]]
      expect(tour(p, read, start, route), `seed ${seed}, drop ${drop}`).toBe('angekommen')
    }
  }
  expect(seen.get('Gefach')?.size).toBe(3)
  expect(seen.get('Fachwerk')?.size).toBe(3)
  expect(seen.get('Dachdeckung')?.size).toBe(2)
  expect(seen.get('Balkenfarbe')?.size).toBe(2)
  expect(seen.get('Brunnen')?.size).toBe(2)
})

test('the generated inn matches its overview and keeps its forgotten-things chest stocked', () => {
  let world: World | undefined, p: IslandPrefab | undefined
  for (let i = 0; i < 12 && !p; i++) {
    world = new World('kettle-inn', `herbstwald:Kupferkessel ${i}~reich`, [], undefined, true, undefined, 768, 'oval', 'herbstwald')
    p = world.terrain.prefabs.find(site => site.design === kettleInn)
  }
  expect(p).toBeDefined()
  for (let cz = chunkOf(p!.minZ); cz <= chunkOf(p!.maxZ); cz++) {
    for (let cx = chunkOf(p!.minX); cx <= chunkOf(p!.maxX); cx++) {
      world!.acceptData(cx, cz, world!.request(cx, cz).revision, world!.terrain.generate(cx, cz))
    }
  }
  for (const [[x, y, z], id] of p!.overview()) expect(world!.read(x, y, z)).toBe(id)
  const [chest] = p!.chests
  expect(world!.chests.read(chest.at).count(Item.CopperIngot)).toBe(3)
})
