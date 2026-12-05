import { expect, test } from 'vitest'
import { bodyClear } from '../src/game/player'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import clanDomes from '../src/world/prefabs/island/definitions/expeditions/clan-domes'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { SHELLS } from '../src/world/prefabs/island/parts/clan-domes/compound'
import { World } from '../src/world/world'
import { accessStart, center, prefabReader, tour } from './support/prefab-tour'

const yard: Vec3 = [0, 1, 9]

test('every seed of the clan compound leads through the gate into the chief\'s dome, the kitchen and a dwelling', () => {
  for (const biome of ['savanne', 'kupfercanyon', 'steppe'] as const) expect(islandPrefabCatalog.regionalFor(biome)).toContain(clanDomes)
  const seen = new Map<string, Set<string | number>>()
  for (let seed = 0; seed < 12; seed++) {
    for (const drop of [1, 4]) {
      const ground = 70 - drop
      const p = new IslandPrefab(clanDomes, [5, 70, 3], seed, prefabPalette('savanne', clanDomes, seed), () => ground,
        undefined, seed % 4)
      for (const [key, value] of p.configuration) seen.set(key, (seen.get(key) ?? new Set()).add(value))
      expect(p.accessPoints).toHaveLength(1)
      expect(p.chests).toHaveLength(1)
      expect(p.workspots).toHaveLength(2)
      const read = prefabReader(p, ground)
      const start = accessStart(p)
      expect(bodyClear(center(start), read)).toBe(true)
      expect(tour(p, read, start, [[0, 1, 15], yard, [3, 1, 3], [3, 1, -1], [0, 1, -3], [0, 1, -7]]), `seed ${seed}, Häuptling`).toBe('angekommen')
      expect(tour(p, read, start, [[0, 1, 15], yard, [-3, 1, 7], [-6, 1, 7]]), `seed ${seed}, Küche`).toBe('angekommen')
      expect(tour(p, read, start, [[0, 1, 15], yard, [3, 1, 3], [3, 1, -2], [7, 1, -2]]), `seed ${seed}, Wohnkuppel`).toBe('angekommen')
    }
  }
  expect(seen.get('Lehm')?.size).toBe(2)
  expect(seen.get('Häute')?.size).toBe(3)
}, 30_000)

test('each shell closes in a solid tip and the kitchen keeps its smoke hole open', () => {
  const p = new IslandPrefab(clanDomes, [0, 70, 0], 2, prefabPalette('savanne', clanDomes, 2), () => 69, undefined, 0)
  const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
  for (const shell of Object.values(SHELLS)) {
    if (!('vent' in shell)) expect(at(shell.x, shell.height + 1, shell.z)).not.toBe(Block.Air)
  }
  const { x, z, height } = SHELLS.kitchen
  expect(at(x, height + 1, z)).toBe(Block.Air)
  expect(at(x, 1, z)).toBe(Block.Campfire)
})

test('a generated savanna island builds the compound where its overview and chunks agree', () => {
  let world: World | undefined, p: IslandPrefab | undefined
  for (let i = 0; i < 12 && !p; i++) {
    world = new World('clan-domes', `savanne:Kuppelgehöft ${i}~reich`, [], undefined, true, undefined, 768, 'oval', 'savanne')
    p = world.terrain.prefabs.find(site => site.design === clanDomes)
  }
  expect(p).toBeDefined()
  for (let cz = chunkOf(p!.minZ); cz <= chunkOf(p!.maxZ); cz++) {
    for (let cx = chunkOf(p!.minX); cx <= chunkOf(p!.maxX); cx++) {
      world!.acceptData(cx, cz, world!.request(cx, cz).revision, world!.terrain.generate(cx, cz))
    }
  }
  for (const [[x, y, z], id] of p!.overview()) expect(world!.read(x, y, z)).toBe(id)
  expect(world!.chests.read(p!.chests[0].at).count(Item.CopperIngot)).toBe(4)
}, 30_000)
