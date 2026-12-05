import { expect, test } from 'vitest'
import { bodyClear } from '../src/game/player'
import { Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import kettleInn from '../src/world/prefabs/island/definitions/expeditions/kettle-inn'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { World } from '../src/world/world'
import { accessStart, center, prefabReader, tour } from './support/prefab-tour'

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
      const read = prefabReader(p, ground)
      const start = accessStart(p)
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
