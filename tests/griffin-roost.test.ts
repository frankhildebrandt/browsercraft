import { expect, test } from 'vitest'
import { bodyClear } from '../src/game/player'
import { Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import griffinRoost from '../src/world/prefabs/island/definitions/expeditions/griffin-roost'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { spiralSteps } from '../src/world/prefabs/island/parts/griffin-roost/spiral'
import { ROOST } from '../src/world/prefabs/island/parts/griffin-roost/tower'
import { World } from '../src/world/world'
import { accessStart, center, prefabReader, tour } from './support/prefab-tour'

/** Follow the spiral on its outer lane: the cell of each step nearest the wall. */
const climb: Vec3[] = spiralSteps(ROOST.platform).map(({ cells, y }) => {
  const [x, z] = cells.reduce((a, b) => Math.max(Math.abs(b[0]), Math.abs(b[1])) > Math.max(Math.abs(a[0]), Math.abs(a[1])) ? b : a)
  return [x, y + 1, z]
})

test('the griffin roost spiral climbs two turns from the door to the platform without a step higher than one block', () => {
  const steps = spiralSteps(ROOST.platform)
  expect(steps.at(-1)!.y).toBe(ROOST.platform)
  for (let i = 1; i < steps.length; i++) expect(steps[i].y - steps[i - 1].y).toBeLessThanOrEqual(1)
  expect(steps.filter(step => step.climb !== undefined)).toHaveLength(ROOST.platform)
})

test('every seed of the griffin roost can be climbed to the landing deck and its keeper\'s shed reached', () => {
  for (const biome of ['klippen', 'koenigsgipfel', 'tafelkrone'] as const) expect(islandPrefabCatalog.regionalFor(biome)).toContain(griffinRoost)
  const seen = new Map<string, Set<string | number>>()
  for (let seed = 0; seed < 16; seed++) {
    for (const drop of [1, 5]) {
      const ground = 70 - drop
      const p = new IslandPrefab(griffinRoost, [-3, 70, 12], seed, prefabPalette('klippen', griffinRoost, seed), () => ground,
        undefined, seed % 4)
      for (const [key, value] of p.configuration) seen.set(key, (seen.get(key) ?? new Set()).add(value))
      expect(p.accessPoints).toHaveLength(1)
      expect(p.chests).toHaveLength(1)
      expect(p.workspots.length).toBeGreaterThanOrEqual(2)
      const read = prefabReader(p, ground)
      const start = accessStart(p)
      expect(bodyClear(center(start), read)).toBe(true)
      const top = ROOST.platform + 1
      expect(tour(p, read, start, [[0, 1, 7], [0, 1, 5], [0, 1, 3], ...climb,
        [1, top, -3], [3, top, -3], [3, top, 3], [0, top, 3], [0, top, 8]]), `seed ${seed}, Aufstieg`).toBe('angekommen')
      expect(tour(p, read, start, [[0, 1, 7], [-6, 1, 8], [-10, 1, 5], [-10, 1, 3], [-10, 1, 1], [-10, 1, -1]]), `seed ${seed}, Schuppen`).toBe('angekommen')
    }
  }
  expect(seen.get('Mauerwerk')?.size).toBe(2)
  expect(seen.get('Banner')?.size).toBe(3)
  expect(seen.get('Sitzstangen')?.size).toBe(3)
}, 30_000)

test('a generated cliff island raises the roost where its overview and chunks agree', () => {
  let world: World | undefined, p: IslandPrefab | undefined
  for (let i = 0; i < 12 && !p; i++) {
    world = new World('griffin-roost', `klippen:Greifenhorst ${i}~reich`, [], undefined, true, undefined, 768, 'oval', 'klippen')
    p = world.terrain.prefabs.find(site => site.design === griffinRoost)
  }
  expect(p).toBeDefined()
  for (let cz = chunkOf(p!.minZ); cz <= chunkOf(p!.maxZ); cz++) {
    for (let cx = chunkOf(p!.minX); cx <= chunkOf(p!.maxX); cx++) {
      world!.acceptData(cx, cz, world!.request(cx, cz).revision, world!.terrain.generate(cx, cz))
    }
  }
  for (const [[x, y, z], id] of p!.overview()) expect(world!.read(x, y, z)).toBe(id)
  expect(world!.chests.read(p!.chests[0].at).count(Item.HarborOats)).toBe(6)
})
