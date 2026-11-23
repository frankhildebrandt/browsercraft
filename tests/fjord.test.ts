import { expect, test } from 'vitest'
import { makeSurfaces } from '../src/render/materials'
import { recipes } from '../src/items/recipes'
import { Block } from '../src/world/block-ids'
import { islandBiome } from '../src/world/biomes'
import { EXPEDITION_GENERATOR_VERSION, GENERATOR_VERSION, chunkOf, columnIndex, localOf } from '../src/world/grid'
import { WATERLINE } from '../src/world/ocean'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import { Terrain } from '../src/world/terrain'
import { faceTile } from '../src/world/tiles'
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
