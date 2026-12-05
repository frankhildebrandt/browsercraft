import { expect, test } from 'vitest'
import { bodyClear } from '../src/game/player'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import rainTemple from '../src/world/prefabs/island/definitions/expeditions/rain-temple'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { PLATFORM, STAIR } from '../src/world/prefabs/island/parts/rain-temple/pyramid'
import { SANCTUM } from '../src/world/prefabs/island/parts/rain-temple/sanctum'
import { World } from '../src/world/world'
import { accessStart, center, prefabReader, tour } from './support/prefab-tour'

const floor = PLATFORM + 1
/** Up the grand stair in thirds, then through the three chambers. */
const climb: Vec3[] = [
  [0, 1, STAIR.foot + 3], [0, 2, STAIR.foot], [0, 9, STAIR.foot - 7], [0, floor, STAIR.top],
  [0, floor, SANCTUM.front + 2], [0, floor, SANCTUM.front - 1], [0, floor, SANCTUM.cross[0] - 1], [0, floor, SANCTUM.back + 2],
]

test('every seed of the rain temple climbs from the plaza to its back chamber', () => {
  for (const biome of ['regenwald', 'ebenholzdschungel'] as const) expect(islandPrefabCatalog.regionalFor(biome)).toContain(rainTemple)
  const seen = new Map<string, Set<string | number>>()
  for (let seed = 0; seed < 12; seed++) {
    for (const drop of [1, 5]) {
      const ground = 70 - drop
      const p = new IslandPrefab(rainTemple, [4, 70, -6], seed, prefabPalette('regenwald', rainTemple, seed), () => ground,
        undefined, seed % 4)
      for (const [key, value] of p.configuration) seen.set(key, (seen.get(key) ?? new Set()).add(value))
      expect(p.accessPoints).toHaveLength(1)
      expect(p.chests).toHaveLength(1)
      expect(p.workspots).toHaveLength(1)
      const read = prefabReader(p, ground)
      const start = accessStart(p)
      expect(bodyClear(center(start), read)).toBe(true)
      expect(tour(p, read, start, climb), `seed ${seed}, drop ${drop}`).toBe('angekommen')
    }
  }
  expect(seen.get('Mauerwerk')?.size).toBe(3)
  expect(seen.get('Zustand')?.size).toBe(2)
}, 30_000)

test('the roof comb rises above the vault with a glowing pair of eyes facing the stair', () => {
  const p = new IslandPrefab(rainTemple, [0, 70, 0], 3, prefabPalette('regenwald', rainTemple, 3), () => 69, undefined, 0)
  const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
  const top = floor + SANCTUM.wall
  expect(at(0, top - 1, SANCTUM.cross[0] - 1)).toBe(Block.Air)
  expect(at(-1, top + 5, SANCTUM.cross[1])).toBe(Block.TotemEye)
  expect(at(1, top + 5, SANCTUM.cross[1])).toBe(Block.TotemEye)
  expect(at(0, top + 8, SANCTUM.cross[1])).not.toBe(Block.Air)
})

test('a generated rainforest island raises the temple where its overview and chunks agree', () => {
  let world: World | undefined, p: IslandPrefab | undefined
  for (let i = 0; i < 12 && !p; i++) {
    world = new World('rain-temple', `regenwald:Stufentempel ${i}~reich`, [], undefined, true, undefined, 768, 'oval', 'regenwald')
    p = world.terrain.prefabs.find(site => site.design === rainTemple)
  }
  expect(p).toBeDefined()
  for (let cz = chunkOf(p!.minZ); cz <= chunkOf(p!.maxZ); cz++) {
    for (let cx = chunkOf(p!.minX); cx <= chunkOf(p!.maxX); cx++) {
      world!.acceptData(cx, cz, world!.request(cx, cz).revision, world!.terrain.generate(cx, cz))
    }
  }
  for (const [[x, y, z], id] of p!.overview()) expect(world!.read(x, y, z)).toBe(id)
  expect(world!.chests.read(p!.chests[0].at).count(Item.Emerald)).toBe(1)
}, 30_000)
