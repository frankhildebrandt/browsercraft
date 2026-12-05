import { expect, test } from 'vitest'
import { bodyClear } from '../src/game/player'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import moonStepwell from '../src/world/prefabs/island/definitions/expeditions/moon-stepwell'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { PIT, tierFloor, tierHalf } from '../src/world/prefabs/island/parts/moon-stepwell/pit'
import { World } from '../src/world/world'
import { accessStart, center, prefabReader, tour } from './support/prefab-tour'

const ground = tierHalf(0) + 1
const entry: Vec3[] = [[0, 1, ground + 2], [0, 1, ground]]
/** Down the front: each pair of flights stands on the outer ring of the tier below and is entered from its inner ring. */
const descent: Vec3[] = [
  [9, 1, 11], [9, 1, 10], [7, -1, 10], [7, -1, 9],
  [2, -1, 9], [2, -1, 8], [0, -3, 8], [0, -3, 7],
  [5, -3, 7], [5, -3, 6], [3, -5, 6], [3, -5, 5],
  [2, -5, 5], [2, -5, 4], [0, -7, 4], [0, -7, 3],
]

test('the descent waypoints follow the tiers of the pit', () => {
  expect(descent.at(-1)![1]).toBe(tierFloor(PIT.tiers - 1) + 1)
  expect(descent.at(-1)![2]).toBe(PIT.pool + 1)
})

test('every seed of the moon stepwell can be walked down to the pool, back up and into the pavilion', () => {
  expect(islandPrefabCatalog.regionalFor('mondseen')).toContain(moonStepwell)
  const seen = new Set<string | number>()
  for (let seed = 0; seed < 12; seed++) {
    for (const drop of [1, 4]) {
      const level = 70 - drop
      const p = new IslandPrefab(moonStepwell, [2, 70, -4], seed, prefabPalette('mondseen', moonStepwell, seed), () => level,
        undefined, seed % 4)
      seen.add(p.configuration.get('Stein')!)
      expect(p.accessPoints).toHaveLength(1)
      expect(p.chests).toHaveLength(1)
      expect(p.workspots).toHaveLength(2)
      const read = prefabReader(p, level)
      const start = accessStart(p)
      expect(bodyClear(center(start), read)).toBe(true)
      expect(tour(p, read, start, [...entry, ...descent]), `seed ${seed}, hinab`).toBe('angekommen')
      expect(tour(p, read, start, [...entry, ...descent, ...[...descent].reverse(), [0, 1, ground]]), `seed ${seed}, hinauf`).toBe('angekommen')
      expect(tour(p, read, start, [...entry, [ground, 1, ground], [ground, 1, -ground], [1, 1, -ground], [1, 1, -ground - 2]]),
        `seed ${seed}, Pavillon`).toBe('angekommen')
    }
  }
  expect(seen.size).toBe(3)
}, 60_000)

test('the pool holds water round the moon pillar at the bottom of the pit', () => {
  const p = new IslandPrefab(moonStepwell, [0, 70, 0], 1, prefabPalette('mondseen', moonStepwell, 1), () => 69, undefined, 0)
  const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
  const y = tierFloor(PIT.tiers - 1)
  expect(at(0, y, 0)).toBe(Block.MoonIvory)
  expect(at(PIT.pool, y, 0)).toBe(Block.Water)
  expect(at(0, y + 1, PIT.pool + 1)).toBe(Block.Air)
})

test('a generated moon lake island sinks the stepwell where its overview and chunks agree', () => {
  let world: World | undefined, p: IslandPrefab | undefined
  for (let i = 0; i < 12 && !p; i++) {
    world = new World('moon-stepwell', `mondseen:Mondbrunnen ${i}~reich`, [], undefined, true, undefined, 768, 'oval', 'mondseen')
    p = world.terrain.prefabs.find(site => site.design === moonStepwell)
  }
  expect(p).toBeDefined()
  for (let cz = chunkOf(p!.minZ); cz <= chunkOf(p!.maxZ); cz++) {
    for (let cx = chunkOf(p!.minX); cx <= chunkOf(p!.maxX); cx++) {
      world!.acceptData(cx, cz, world!.request(cx, cz).revision, world!.terrain.generate(cx, cz))
    }
  }
  for (const [[x, y, z], id] of p!.overview()) expect(world!.read(x, y, z)).toBe(id)
  expect(world!.chests.read(p!.chests[0].at).count(Item.SilverIngot)).toBe(3)
}, 30_000)
