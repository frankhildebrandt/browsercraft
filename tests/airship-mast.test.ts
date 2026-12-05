import { expect, test } from 'vitest'
import { bodyClear } from '../src/game/player'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import airshipMast from '../src/world/prefabs/island/definitions/expeditions/airship-mast'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { AIRSHIP, hullRadius } from '../src/world/prefabs/island/parts/airship-mast/airship'
import { MAST } from '../src/world/prefabs/island/parts/airship-mast/mast'
import { spiralSteps } from '../src/world/prefabs/island/parts/griffin-roost/spiral'
import { World } from '../src/world/world'
import { accessStart, center, prefabReader, tour } from './support/prefab-tour'

/** Follow the spiral on its outer lane: the cell of each step nearest the shaft wall. */
const climb: Vec3[] = spiralSteps(MAST.platform).map(({ cells, y }) => {
  const [x, z] = cells.reduce((a, b) => Math.max(Math.abs(b[0]), Math.abs(b[1])) > Math.max(Math.abs(a[0]), Math.abs(a[1])) ? b : a)
  return [x, y + 1, z]
})
const top = MAST.platform + 1

test('the hull is closed from nose to tail and its nose meets the mooring arm', () => {
  expect(hullRadius(AIRSHIP.nose)).toBeGreaterThanOrEqual(0)
  expect(hullRadius(AIRSHIP.nose + AIRSHIP.half)).toBe(AIRSHIP.radius)
  const p = new IslandPrefab(airshipMast, [0, 70, 0], 1, prefabPalette('salzpfanne', airshipMast, 1), () => 69, undefined, 0)
  const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
  expect(at(0, AIRSHIP.axis, AIRSHIP.nose - 1)).toBe(Block.IronCasement)
  expect(at(0, AIRSHIP.axis, AIRSHIP.nose)).not.toBe(Block.Air)
  expect(at(0, AIRSHIP.axis + AIRSHIP.radius, AIRSHIP.nose + AIRSHIP.half)).not.toBe(undefined)
})

test('every seed of the airship mast can be climbed to the mooring platform and its winding house entered', () => {
  expect(islandPrefabCatalog.regionalFor('salzpfanne')).toContain(airshipMast)
  const seen = new Map<string, Set<string | number>>()
  for (let seed = 0; seed < 12; seed++) {
    for (const drop of [1, 4]) {
      const ground = 70 - drop
      const p = new IslandPrefab(airshipMast, [3, 70, -2], seed, prefabPalette('salzpfanne', airshipMast, seed), () => ground,
        undefined, seed % 4)
      for (const [key, value] of p.configuration) seen.set(key, (seen.get(key) ?? new Set()).add(value))
      expect(p.accessPoints).toHaveLength(1)
      expect(p.chests).toHaveLength(1)
      expect(p.workspots).toHaveLength(2)
      const read = prefabReader(p, ground)
      const start = accessStart(p)
      expect(bodyClear(center(start), read)).toBe(true)
      expect(tour(p, read, start, [[0, 1, 6], [0, 1, 5], [0, 1, 3], ...climb,
        [1, top, -3], [3, top, -3], [3, top, 3], [3, top, 5], [0, top, 5]]), `seed ${seed}, Mast`).toBe('angekommen')
      expect(tour(p, read, start, [[0, 1, 6], [9, 1, 2], [9, 1, 0], [9, 1, -1]]), `seed ${seed}, Windenhaus`).toBe('angekommen')
    }
  }
  expect(seen.get('Hülle')?.size).toBe(3)
  expect(seen.get('Leitwerk')?.size).toBe(3)
}, 30_000)

test('a generated salt flat island raises the mast where its overview and chunks agree', () => {
  let world: World | undefined, p: IslandPrefab | undefined
  for (let i = 0; i < 16 && !p; i++) {
    world = new World('airship-mast', `salzpfanne:Ankermast ${i}~reich`, [], undefined, true, undefined, 768, 'oval', 'salzpfanne')
    p = world.terrain.prefabs.find(site => site.design === airshipMast)
  }
  expect(p).toBeDefined()
  for (let cz = chunkOf(p!.minZ); cz <= chunkOf(p!.maxZ); cz++) {
    for (let cx = chunkOf(p!.minX); cx <= chunkOf(p!.maxX); cx++) {
      world!.acceptData(cx, cz, world!.request(cx, cz).revision, world!.terrain.generate(cx, cz))
    }
  }
  for (const [[x, y, z], id] of p!.overview()) expect(world!.read(x, y, z)).toBe(id)
  expect(world!.chests.read(p!.chests[0].at).count(Item.StormRivet)).toBe(4)
}, 30_000)
