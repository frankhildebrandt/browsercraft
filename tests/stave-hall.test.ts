import { expect, test } from 'vitest'
import { bodyClear } from '../src/game/player'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import staveHall from '../src/world/prefabs/island/definitions/expeditions/stave-hall'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { HALL } from '../src/world/prefabs/island/parts/stave-hall/hall'
import { World } from '../src/world/world'
import { accessStart, center, prefabReader, tour } from './support/prefab-tour'

const { nave, ambulatory: amb } = HALL
const porch: Vec3[] = [[0, 1, amb.z1], [0, 1, amb.z1 - 1]]

test('every seed of the stave hall leads through the portal to the table and round the ambulatory', () => {
  expect(islandPrefabCatalog.regionalFor('frostfjord')).toContain(staveHall)
  const seen = new Map<string, Set<string | number>>()
  for (let seed = 0; seed < 12; seed++) {
    for (const drop of [1, 4]) {
      const ground = 70 - drop
      const p = new IslandPrefab(staveHall, [-3, 70, 6], seed, prefabPalette('frostfjord', staveHall, seed), () => ground,
        undefined, seed % 4)
      for (const [key, value] of p.configuration) seen.set(key, (seen.get(key) ?? new Set()).add(value))
      expect(p.accessPoints).toHaveLength(1)
      expect(p.chests).toHaveLength(1)
      expect(p.workspots).toHaveLength(1)
      const read = prefabReader(p, ground)
      const start = accessStart(p)
      expect(bodyClear(center(start), read)).toBe(true)
      expect(tour(p, read, start, [...porch, [0, 1, nave.z1], [0, 1, 3], [0, 1, nave.z0 + 2]]), `seed ${seed}, Halle`).toBe('angekommen')
      expect(tour(p, read, start, [...porch, [amb.x - 1, 1, amb.z1 - 1], [amb.x - 1, 1, amb.z0 + 1], [-amb.x + 1, 1, amb.z0 + 1],
        [-amb.x + 1, 1, amb.z1 - 1]]), `seed ${seed}, Umgang`).toBe('angekommen')
    }
  }
  expect(seen.get('Schindeln')?.size).toBe(2)
  expect(seen.get('Wände')?.size).toBe(2)
}, 30_000)

test('the turret rises above the nave ridge and dragon heads crown both gables', () => {
  const p = new IslandPrefab(staveHall, [0, 70, 0], 1, prefabPalette('frostfjord', staveHall, 1), () => 69, undefined, 0)
  const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
  const ridge = HALL.eave + nave.x + 1
  for (const z of [nave.z1 + 3, nave.z0 - 3]) expect(at(0, ridge + 1, z)).toBe(Block.WaveCarving)
  expect(at(0, ridge + 2, 0)).toBe(Block.HangingLantern)
  expect(at(HALL.turret, ridge, 0)).not.toBe(Block.Air)
})

test('a generated frost fjord island raises the hall where its overview and chunks agree', () => {
  let world: World | undefined, p: IslandPrefab | undefined
  for (let i = 0; i < 12 && !p; i++) {
    world = new World('stave-hall', `frostfjord:Stabhalle ${i}~reich`, [], undefined, true, undefined, 768, 'oval', 'frostfjord')
    p = world.terrain.prefabs.find(site => site.design === staveHall)
  }
  expect(p).toBeDefined()
  for (let cz = chunkOf(p!.minZ); cz <= chunkOf(p!.maxZ); cz++) {
    for (let cx = chunkOf(p!.minX); cx <= chunkOf(p!.maxX); cx++) {
      world!.acceptData(cx, cz, world!.request(cx, cz).revision, world!.terrain.generate(cx, cz))
    }
  }
  for (const [[x, y, z], id] of p!.overview()) expect(world!.read(x, y, z)).toBe(id)
  expect(world!.chests.read(p!.chests[0].at).count(Item.FrostSloes)).toBe(5)
}, 30_000)
