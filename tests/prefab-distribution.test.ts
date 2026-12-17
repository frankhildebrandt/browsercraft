import { expect, test } from 'vitest'
import { Block } from '../src/world/block-ids'
import { WATERLINE } from '../src/world/ocean'
import { IslandPrefabs } from '../src/world/prefabs/island/placement'
import { definePrefab } from '../src/world/prefabs/island/prefab-design'
import { PrefabCatalog, islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import { Terrain } from '../src/world/terrain'

test.each(['sumpf', 'flutgarten', 'alpen'] as const)('one discovery in %s stays regional even after city and trail planning', biome => {
  const seed = biome + ':Feldstudie 0'
  const wild = new Terrain(seed + '~wild', undefined, 512, 'oval')
  const sparse = new Terrain(seed + '~vereinzelt', undefined, 512, 'oval')
  expect(wild.prefabs.map(p => p.design.id)).toEqual([])
  expect(sparse.prefabs.map(p => p.design.id)).toHaveLength(1)
  expect([...islandPrefabCatalog.regionalFor(biome), ...islandPrefabCatalog.signaturesFor(biome)])
    .toContain(sparse.prefabs[0].design)
})

test('rich islands mix families without repeating a roadside design or a dive', () => {
  for (const biome of ['wueste', 'steppe', 'mammutwald', 'perlenlagune', 'kronenfall']) {
    const terrain = new Terrain(biome + ':Feldstudie 0~reich', undefined, 512, 'oval')
    const finds = terrain.surfacePrefabs.filter(({ design }) =>
      islandPrefabCatalog.forSite(design.site).includes(design) || islandPrefabCatalog.underwater.includes(design))
    const types = finds.map(p => p.design.family)
    expect(new Set(finds.map(p => p.design.id)).size, biome).toBe(finds.length)
    expect(new Set(types).size, biome).toBeGreaterThanOrEqual(5)
    expect(types.filter(type => type === 'outpost').length, biome).toBeLessThanOrEqual(2)
    if (biome === 'wueste' || biome === 'steppe') {
      const dry = finds.filter(p => p.design.site !== 'reef' && p.design.site !== 'shallows')
      expect(dry.length, biome).toBeGreaterThanOrEqual(finds.length / 2)
    }
  }
})

test('a reef needs water over its highest block even when the seabed passes all depth probes', () => {
  const temple = definePrefab({
    lore: { stories: ['Einige Stufen verschwinden im Sand.'] },
    id: 'test-reef', name: 'Rifftempel', family: 'reef', site: 'reef', trimOffset: 0,
    profile: { width: 3, length: 3, height: 6, groundProbeReach: 4 },
  }, p => p.post(0, 5, 0, Block.TideLimestone))
  const shelf = (depth: number) => new IslandPrefabs({
    width: 512, depth: 512, minX: -256, maxX: 255, minZ: -256, maxZ: 255, lakes: [],
    biome: 'suedsee', discoveryDensity: 'reich', surface: () => WATERLINE - depth, waterlineAt: () => WATERLINE,
    forbiddenPrefabGround: () => false, forestCoverage: () => 0,
  }, 21, new PrefabCatalog([temple])).features
  expect(shelf(7)).toHaveLength(1)
  expect(shelf(6)).toHaveLength(0)
})

test('normal density gives late entries in a regional catalogue a turn on equally suitable land', () => {
  const designs = ['Glocke', 'Uhr', 'Mühle', 'Hof', 'Markt'].map(name => definePrefab({
    lore: { stories: [name] }, id: name, name, family: 'square', site: 'field', trimOffset: 0,
    profile: { width: 3, length: 3, height: 3, groundProbeReach: 4 },
  }, p => p.post(0, 3, 0, Block.Granite)))
  const catalog = new PrefabCatalog([], [], { kronenfall: designs })
  const seen = new Set<string>()
  for (let seed = 0; seed < 14; seed++) {
    const sites = new IslandPrefabs({
      width: 512, depth: 512, minX: -256, maxX: 255, minZ: -256, maxZ: 255, lakes: [],
      biome: 'kronenfall', discoveryDensity: 'normal', surface: () => WATERLINE + 8, waterlineAt: () => WATERLINE,
      forbiddenPrefabGround: () => false, forestCoverage: () => 0,
    }, seed, catalog).features.filter(site => designs.includes(site.design))
    expect(sites).toHaveLength(2)
    for (const site of sites) seen.add(site.design.id)
  }
  expect(seen).toEqual(new Set(designs.map(d => d.id)))
})
