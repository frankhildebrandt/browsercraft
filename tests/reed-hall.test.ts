import { expect, test } from 'vitest'
import { bodyClear } from '../src/game/player'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import reedHall from '../src/world/prefabs/island/definitions/expeditions/reed-hall'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { VAULT, archTop } from '../src/world/prefabs/island/parts/reed-hall/hall'
import { World } from '../src/world/world'
import { accessStart, center, prefabReader, tour } from './support/prefab-tour'

const { front, back } = VAULT
const inside: Vec3[] = [[0, 1, front + 2], [0, 1, front], [0, 1, front - 1], [2, 1, front - 2], [2, 1, front - 4], [1, 1, front - 5], [0, 1, 0], [0, 1, back + 2]]

test('the vault closes from wall to crown without a gap between columns', () => {
  for (let x = 0; x < VAULT.half; x++) expect(archTop(x) - archTop(x + 1)).toBeGreaterThanOrEqual(0)
  expect(archTop(0)).toBe(VAULT.crown)
  expect(archTop(3)).toBeGreaterThanOrEqual(3)
})

test('every seed of the reed hall leads past the hearth to the chest at the far end', () => {
  expect(islandPrefabCatalog.regionalFor('sumpf')).toContain(reedHall)
  const seen = new Map<string, Set<string | number>>()
  for (let seed = 0; seed < 12; seed++) {
    for (const drop of [1, 4]) {
      const ground = 70 - drop
      const p = new IslandPrefab(reedHall, [6, 70, 1], seed, prefabPalette('sumpf', reedHall, seed), () => ground, undefined, seed % 4)
      for (const [key, value] of p.configuration) seen.set(key, (seen.get(key) ?? new Set()).add(value))
      expect(p.accessPoints).toHaveLength(1)
      expect(p.chests).toHaveLength(1)
      expect(p.workspots.map(spot => spot.chore)).toEqual(['stock', 'hammer'])
      const read = prefabReader(p, ground)
      const start = accessStart(p)
      expect(bodyClear(center(start), read)).toBe(true)
      expect(tour(p, read, start, inside), `seed ${seed}`).toBe('angekommen')
      const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
      expect(at(0, archTop(0), 0)).not.toBe(Block.Air)
    }
  }
  expect(seen.get('Matten')?.size).toBe(2)
  expect(seen.get('Teppiche')?.size).toBe(2)
}, 30_000)

test('a generated swamp island raises the reed hall where its overview and chunks agree', () => {
  let world: World | undefined, p: IslandPrefab | undefined
  for (let i = 0; i < 16 && !p; i++) {
    world = new World('reed-hall', `sumpf:Schilfhalle ${i}~reich`, [], undefined, true, undefined, 768, 'oval', 'sumpf')
    p = world.terrain.prefabs.find(site => site.design === reedHall)
  }
  expect(p).toBeDefined()
  for (let cz = chunkOf(p!.minZ); cz <= chunkOf(p!.maxZ); cz++) {
    for (let cx = chunkOf(p!.minX); cx <= chunkOf(p!.maxX); cx++) {
      world!.acceptData(cx, cz, world!.request(cx, cz).revision, world!.terrain.generate(cx, cz))
    }
  }
  for (const [[x, y, z], id] of p!.overview()) expect(world!.read(x, y, z)).toBe(id)
  expect(world!.chests.read(p!.chests[0].at).count(Item.BrinePearl)).toBe(2)
}, 30_000)
