import { expect, test } from 'vitest'
import { islandBiome } from '../src/world/biomes'
import { expeditionBiomes } from '../src/world/expedition-biomes'
import { expeditionDensities, expeditionDensity, splitExpeditionSeed } from '../src/world/expedition-density'
import { GENERATOR_VERSION, URBAN_REGION_VERSION, chunkOf, columnIndex, localOf } from '../src/world/grid'
import { Block } from '../src/world/block-ids'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import { Terrain } from '../src/world/terrain'
import { World } from '../src/world/world'

test('each expedition biome can be reached or selected by seed and has a buildable site of its own', () => {
  const biomes = Object.keys(expeditionBiomes) as (keyof typeof expeditionBiomes)[]
  const drawn = new Set(Array.from({ length: 512 }, (_, i) => islandBiome(`Überfahrt ${i}`, GENERATOR_VERSION)))
  for (const biome of biomes) {
    expect(drawn.has(biome), biome).toBe(true)
    expect(islandBiome(`${biome}:Expedition 1~reich`, GENERATOR_VERSION)).toBe(biome)
    expect(islandBiome(`${biome}:Expedition 1`, URBAN_REGION_VERSION)).not.toBe(biome)
    let location: { terrain: Terrain; prefab: Terrain['prefabs'][number] } | undefined
    for (let i = 0; i < 4 && !location; i++) {
      const terrain = new Terrain(`${biome}:Expedition ${i}~reich`, undefined, 1024, 'oval', biome)
      const prefab = terrain.prefabs.find(prefab => islandPrefabCatalog.regionalFor(biome).includes(prefab.design))
      if (prefab) location = { terrain, prefab }
    }
    expect(location, biome).toBeDefined()
    const { terrain, prefab } = location!
    const generated = new Map<string, Uint16Array>()
    for (const [[x, y, z], id] of prefab.overview()) {
      const cx = chunkOf(x), cz = chunkOf(z), key = `${cx},${cz}`
      if (!generated.has(key)) generated.set(key, terrain.generate(cx, cz))
      expect(generated.get(key)![columnIndex(localOf(x), y, localOf(z))], prefab.design.name).toBe(id)
    }
  }
})

test('seeded density ranges from a protected dock alone to several connected towns', () => {
  const choices = Object.keys(expeditionDensities) as (keyof typeof expeditionDensities)[]
  const automatic = new Set(Array.from({ length: 60 }, (_, index) => expeditionDensity(`Reise ${index}`)))
  expect(automatic).toEqual(new Set(choices))
  expect(splitExpeditionSeed('Messfahrt~ungültig')).toEqual({ base: 'Messfahrt~ungültig' })
  const [wild, sparse, normal, rich] = choices.map(d =>
    new World('expedition', `urban:Expedition 1~${d}`, [], GENERATOR_VERSION, true, undefined, 1024, 'oval', 'urban'))
  expect(wild.terrain.prefabs).toEqual([])
  expect(wild.terrain.urban).toBeUndefined()
  expect(sparse.terrain.prefabs).toHaveLength(1)
  expect(rich.terrain.prefabs.length).toBeGreaterThan(normal.terrain.prefabs.length)
  expect(rich.terrain.urban!.districts.length).toBeGreaterThan(normal.terrain.urban!.districts.length)
  expect(rich.terrain.urban!.roads.paths.length).toBeGreaterThan(0)
  for (const island of [wild, sparse, normal, rich]) expect(island.dock.position).toEqual(wild.dock.position)
  const [x, , z] = wild.dock.position
  const cx = chunkOf(x), cz = chunkOf(z), request = wild.request(cx, cz)
  wild.acceptData(cx, cz, request.revision, wild.terrain.generate(cx, cz))
  expect(wild.dock.atLanding(wild.dock.position)).toBe(true)
})

test('the pearl court, its find and the water share the same generated column', () => {
  const terrain = new Terrain('flutgarten:Expedition 0~vereinzelt', undefined, 1024, 'oval')
  const [court] = terrain.prefabs
  expect(court.design).toBe(islandPrefabCatalog.regionalFor('flutgarten')[0])
  const [[x, y, z]] = [...court.overview()].find(([, id]) => id === Block.DriftPearl)!
  const data = terrain.generate(chunkOf(x), chunkOf(z))
  const at = (height: number) => data[columnIndex(localOf(x), height, localOf(z))]
  expect(at(y)).toBe(Block.DriftPearl)
  expect(at(y + 1)).toBe(Block.Water)
  expect(court.topY).toBeLessThan(terrain.waterlineAt(x, z))
})
