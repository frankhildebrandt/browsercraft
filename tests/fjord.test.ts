import { expect, test } from 'vitest'
import { makeSurfaces } from '../src/render/materials'
import { recipes } from '../src/items/recipes'
import { Block, Item } from '../src/world/block-ids'
import { islandBiome } from '../src/world/biomes'
import { EXPEDITION_GENERATOR_VERSION, GENERATOR_VERSION, chunkOf, columnIndex, columnKey, localOf, type Vec3 } from '../src/world/grid'
import { seedHash } from '../src/world/noise'
import { WATERLINE } from '../src/world/ocean'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import boatstead from '../src/world/prefabs/island/definitions/fjord/boatstead'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { Terrain } from '../src/world/terrain'
import { faceTile } from '../src/world/tiles'
import { larch, woodVariant } from '../src/world/wood-species'
import { World } from '../src/world/world'

const seed = 'windklamm:Kaltwasser'
const create = (density = 'reich') => new Terrain(`${seed}~${density}`, undefined, 1024, 'oval')

test('Windklamm is selected explicitly and can be found on ordinary expeditions', () => {
  expect(islandBiome(seed, GENERATOR_VERSION)).toBe('windklamm')
  expect(islandBiome(seed, EXPEDITION_GENERATOR_VERSION)).not.toBe('windklamm')
  expect(Array.from({ length: 400 }, (_, i) => islandBiome(`Nordfahrt ${i}`, GENERATOR_VERSION))).toContain('windklamm')
})

test.each(['oval', 'wild', 'crescent', 'archipelago', 'strip'] as const)('the %s fjord retains a sea-level route from head to mouth', shape => {
  const terrain = new Terrain(`${seed}~wild`, undefined, 1024, shape)
  const fjord = terrain.fjord!
  for (let u = fjord.head; u <= fjord.reach + 40; u += 1) {
    const [x, z] = fjord.point(u).map(Math.round)
    expect(terrain.surface(x, z), `${shape} ${x},${z}`).toBeLessThan(WATERLINE - 8)
    expect(terrain.waterlineAt(x, z)).toBe(WATERLINE)
  }
  const world = new World(shape, `${seed}~wild`, [], GENERATOR_VERSION, true, undefined, 1024, shape)
  expect(world.dock.atLanding(world.dock.position)).toBe(true)
  expect(terrain.surface(Math.floor(world.dock.moored[0]), Math.floor(world.dock.moored[2]))).toBeLessThanOrEqual(WATERLINE)
})

test('both fjord banks rise above the sea and preserve grassland, conifers and rock in generated columns', () => {
  const terrain = create('wild')
  const fjord = terrain.fjord!
  for (const side of [-1, 1]) {
    const bank = [.2, .45, .7].flatMap(progress => {
      const u = fjord.head + (fjord.reach - fjord.head) * progress
      return Array.from({ length: 48 }, (_, i) => fjord.point(u, i * 3 * side).map(Math.round))
    })
    expect(Math.max(...bank.map(([x, z]) => terrain.surface(x, z)))).toBeGreaterThan(WATERLINE + 45)
    expect(bank.map(([x, z]) => terrain.sampleSurface(x, z)[1])).toContain(Block.FjordGneiss)
  }
  const chunks = [0, 2, -2].flatMap(x => [0, 2, -2].map(z => terrain.generate(x, z)))
  expect(chunks.some(column => column.includes(Block.FjordTurf))).toBe(true)
  expect(chunks.some(column => column.includes(Block.LarchLog))).toBe(true)
  expect(chunks.some(column => column.includes(Block.CloudHawthorn))).toBe(true)
})

test('all four regional designs share the terrain and respect the chosen density', () => {
  const terrain = create()
  const designs = islandPrefabCatalog.regionalFor('windklamm')
  const sites = terrain.prefabs.filter(p => designs.includes(p.design))
  expect(sites.map(site => site.design)).toEqual(designs)
  expect(create('wild').prefabs).toHaveLength(0)
  expect(create('vereinzelt').prefabs.map(p => p.design)).toEqual([designs[0]])
  expect(create('normal').prefabs.filter(p => designs.includes(p.design)).length).toBe(2)
  const kai = sites.find(p => p.design.site === 'reef')!
  expect(kai.topY).toBeLessThan(WATERLINE)
  const [[x, y, z]] = [...kai.overview()].find(([, id]) => id === Block.DriftPearl)!
  const column = terrain.generate(chunkOf(x), chunkOf(z))
  expect(column[columnIndex(localOf(x), y, localOf(z))]).toBe(Block.DriftPearl)
  expect(column[columnIndex(localOf(x), WATERLINE, localOf(z))]).toBe(Block.Water)
})

test('fjord masonry, tarred timber, knotwork and beacons have atlas surfaces and workshop recipes', () => {
  const surfaces = makeSurfaces()
  for (const id of [Block.FjordStonework, Block.TarredTimber, Block.KnotworkStone, Block.FjordBeacon]) {
    expect(surfaces[faceTile(id, 1)]).toBeDefined()
    expect(recipes.find(recipe => recipe.result.id === id)?.station).toBe('bench')
  }
  expect(surfaces[faceTile(Block.FjordBeacon, 1)].emission.some(value => value > 100)).toBe(true)
})

test('the fjord boatstead builds roofed slipways with a clear aisle and supplies in its separate workshop', () => {
  const world = new World('werft', `${seed}~reich`, [], GENERATOR_VERSION, true, undefined, 1024, 'oval')
  const yard = world.terrain.prefabs.find(site => site.design.id === 'fjord-boatstead')!
  const bays = Number(yard.configuration.get('Hellingen'))
  expect([1, 2]).toContain(bays)
  const [seawardX, , seawardZ] = yard.world(0, 0, yard.length + 18)
  const [landwardX, , landwardZ] = yard.world(0, 0, -yard.length - 18)
  expect(world.terrain.surface(seawardX, seawardZ)).toBeLessThan(WATERLINE)
  expect(world.terrain.surface(landwardX, landwardZ)).toBeGreaterThan(WATERLINE)
  const columns = new Map<string, Uint16Array>()
  const voxel = ([x, y, z]: Vec3) => {
    const cx = chunkOf(x), cz = chunkOf(z), key = columnKey(cx, cz)
    if (!columns.has(key)) columns.set(key, world.terrain.generate(cx, cz))
    return columns.get(key)![columnIndex(localOf(x), y, localOf(z))]
  }
  for (let z = -yard.length + 1; z <= yard.length; z++) expect(voxel(yard.world(0, 1, z))).toBe(Block.Air)
  const hullStairs = woodVariant(Block.OakStairs, larch)
  const hullSides = [-4, -3, 3, 4].flatMap(x => [-1, 1].map(offset => voxel(yard.world(x + offset, 3, 2))))
  expect(hullSides.some(id => id >= hullStairs && id < hullStairs + 4)).toBe(true)
  const chest = yard.chests[0]
  expect(voxel(chest.at)).toBe(Block.Chest)
  expect(world.chests.read(chest.at).count(Item.StormRivet)).toBeGreaterThan(0)

  const palette = prefabPalette('windklamm', boatstead, 2)
  const variants = Array.from({ length: 20 }, (_, i) => new IslandPrefab(boatstead, [0, 37, 0], seedHash(`Werft ${i}`), palette, () => 36, undefined, i % 4))
  expect(new Set(variants.map(site => site.configuration.get('Hellingen')))).toEqual(new Set([1, 2]))
  expect(new Set(variants.map(site => site.configuration.get('Nebenräume')))).toEqual(new Set([2, 3]))
  expect(new Set(variants.map(site => site.configuration.get('Schuppendach'))).size).toBe(3)
  expect(variants.every(site => site.chests.length === 1)).toBe(true)
})
