import { expect, test } from 'vitest'
import type { ExpeditionDensity } from '../src/world/expedition-density'
import { seedHash } from '../src/world/noise'
import { WATERLINE } from '../src/world/ocean'
import { islandPrefabCatalog, PrefabCatalog } from '../src/world/prefabs/island/catalog'
import arena from '../src/world/prefabs/island/definitions/expeditions/shar-musikarena'
import { IslandPrefabs } from '../src/world/prefabs/island/placement'

const biomes = ['temperate', 'steppe', 'mediterran', 'alpen', 'hafermark', 'donnerweiden'] as const
const catalog = new PrefabCatalog([], [], { steppe: [arena] })
const meadow = () => WATERLINE + 8

function place(seed: number, surface: (x: number, z: number) => number = meadow,
  discoveryDensity: ExpeditionDensity = 'normal', link = true) {
  const terrain = { biome: 'steppe' as const, discoveryDensity, lakes: [], width: 512, depth: 512,
    minX: -256, maxX: 255, minZ: -256, maxZ: 255, surface, waterlineAt: () => WATERLINE,
    forbiddenPrefabGround: () => false, forestCoverage: () => 0 }
  const plan = new IslandPrefabs(terrain, seed, catalog)
  for (const _ of plan.connectTrailInfill(function* () { return link })) { /* Finish the network. */ }
  return plan.features.filter(p => p.design === arena).map(p => [p.x, p.y, p.z, p.rotation])
}

test('SHAR uses one shared regional design across six lowland biomes', () => {
  for (const biome of biomes) expect(islandPrefabCatalog.regionalFor(biome)).toContain(arena)
  for (const biome of ['suedsee', 'urban', 'vulkan'] as const) {
    expect(islandPrefabCatalog.regionalFor(biome)).not.toContain(arena)
  }
  expect(islandPrefabCatalog.landmarksFor('field')).not.toContain(arena)
  expect(islandPrefabCatalog.designs.filter(design => design.id === arena.id)).toEqual([arena])
})

test('a minority of island seeds place one arena on level, dry ground with a path', () => {
  const seeds = Array.from({ length: 64 }, (_, n) => seedHash('Festivalwiese ' + n))
  const hits = seeds.filter(seed => place(seed).length > 0)
  expect(hits.length).toBeGreaterThan(0)
  expect(hits.length).toBeLessThan(seeds.length / 4)
  const seed = hits[0]
  const site = place(seed)
  expect(site).toHaveLength(1)
  expect(place(seed, meadow, 'reich')).toEqual(site)
  expect(place(seed, meadow, 'normal', false)).toEqual([])
  expect(place(seed, meadow, 'wild')).toEqual([])
  expect(place(seed, meadow, 'vereinzelt')).toEqual([])
  expect(place(seed, () => WATERLINE)).toEqual([])
  expect(place(seed, () => WATERLINE + 80)).toEqual([])
  expect(place(seed, x => WATERLINE + 8 + Math.floor(x / 2))).toEqual([])
})
