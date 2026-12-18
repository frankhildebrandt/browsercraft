import { expect, test } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { bodyClear } from '../src/game/player'
import { Block } from '../src/world/block-ids'
import { GENERATOR_VERSION, cellCoordinates, chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { faceTile } from '../src/world/tiles'
import { World } from '../src/world/world'

const stationSeed = 'temperate:Himmelsbrücke~rakete'

test('only some island seeds get a rocket station, and the explicit suffix keeps the original island landscape', () => {
  const layouts = Array.from({ length: 60 }, (_, i) => new Terrain('Hafen-' + i, GENERATOR_VERSION, 256, 'oval'))
  const ports = layouts.filter(terrain => terrain.dock.station)
  expect(ports.length).toBeGreaterThan(5)
  expect(ports.length).toBeLessThan(45)
  const island = new Terrain(stationSeed, GENERATOR_VERSION, 256, 'oval')
  expect(island.dock.station).toBeDefined()
  expect(island.surface(53, -20)).toBe(new Terrain('temperate:Himmelsbrücke', GENERATOR_VERSION, 256, 'oval').surface(53, -20))
  expect(new Terrain(stationSeed, 95, 256, 'oval').dock.station).toBeUndefined()
})

function load(world: World, position: Vec3) {
  const x = chunkOf(position[0]), z = chunkOf(position[2])
  const column = world.request(x, z)
  if (column.data) return
  const { data, sections, oceanFloor } = world.terrain.generateColumn(x, z)
  world.acceptData(x, z, column.revision, data, oceanFloor, sections)
}

test('the side pier leads from the boat to a protected, walkable rocket pad across chunk boundaries', () => {
  const world = new World('pier', stationSeed, [], GENERATOR_VERSION, true, undefined, 256, 'oval')
  const { dock } = world
  const station = dock.station!
  expect(station.atLanding(dock.position)).toBe(false)
  expect(dock.atLanding(station.position)).toBe(false)
  const [ax, y, z] = station.position
  const [bx] = dock.position
  for (let x = Math.min(ax, bx); x <= Math.max(ax, bx); x++) {
    load(world, [x, y, z])
    expect(bodyClear([x, y, z], world.read), 'clear at ' + x).toBe(true)
    expect(bodyClear([x, y - .1, z], world.read), 'support at ' + x).toBe(false)
  }
  expect(station.atLanding(station.position)).toBe(true)
  expect(world.set(Math.floor(ax), y - 1, Math.floor(z), Block.Air)).toBe(false)
  expect(world.set(Math.floor(ax), y, Math.floor(z), Block.Stone)).toBe(false)
  load(world, station.rocket)
  expect(bodyClear(station.rocket, world.read)).toBe(false)
  expect(world.set(station.x, y + 80, station.z, Block.Stone)).toBe(false)
  expect(world.snapshot()).toHaveLength(0)
})

test('lunar solar arrays are thin, fixed panels with a separate photovoltaic surface', () => {
  const { dock } = new Terrain('Komet', GENERATOR_VERSION, 512, 'oval', 'prismenhain')
  const panels = [...dock.constructionBlocks()].filter(([, id]) => id === Block.SolarPanel)
  expect(panels.length).toBeGreaterThan(20)
  const panel = blocks[Block.SolarPanel]
  expect(panel).toMatchObject({ build: false, dock: true })
  expect(panel.box![1][1]).toBeLessThan(.3)
  expect(faceTile(panel.id, 1)).not.toBe(faceTile(panel.id, 0))
})

test('neither arrangement of the solar arrays cuts into the gantry or landing pad', () => {
  for (let i = 0; i < 32; i++) {
    const { dock } = new Terrain('Selene-' + i, GENERATOR_VERSION, 512, 'oval', 'eisnadeln')
    const cells = [...dock.constructionBlocks()].filter(([, id]) => id === Block.SolarPanel)
    const nearest = Math.min(...cells.map(([index]) => Math.abs(cellCoordinates(index)[0])))
    expect(nearest, 'seed ' + i).toBeGreaterThan(7)
  }
})

test('the highest beacon marks either a narrow antenna or a wide receiver dish, depending on the moon', () => {
  const versions = new Set<string>()
  for (let i = 0; i < 12; i++) {
    const { dock } = new Terrain('Selene-' + i, GENERATOR_VERSION, 512, 'oval', 'eisnadeln')
    const beacons = [...dock.constructionBlocks()].filter(([, id]) => id === Block.FrostBeacon)
    const [x, y, z] = beacons.map(([index]) => cellCoordinates(index)).sort((a, b) => b[1] - a[1])[0]
    const rim = dock.voxel(x + 3, y - 2, z)
    versions.add(rim === Block.WhiteStrake ? 'dish' : 'mast')
    expect(y).toBeLessThan(dock.station!.deck + 24)
  }
  expect(versions).toEqual(new Set(['dish', 'mast']))
})

test('lunar stations vary with the seed around a fixed central pad, with room for eight arrivals and no boating', () => {
  const layouts = new Set<string>()
  for (const seed of ['Komet', 'Transit', 'Orion', 'Lyra', 'Vega', 'Perle', 'Eos', 'Triton']) {
    const world = new World(seed, seed, [], GENERATOR_VERSION, true, undefined, 512, 'oval', 'prismenhain')
    const { station } = world.dock
    expect(station?.rocket).toEqual([.5, 61, .5])
    expect(world.dock.atLanding(world.dock.position)).toBe(false)
    expect(world.dock.position).toEqual(station!.position)
    for (let i = 0; i < 8; i++) {
      const [x, y, z] = world.dock.position
      const position: Vec3 = [x + i % 4 - 2, y, z - Math.floor(i / 4)]
      load(world, position)
      expect(bodyClear(position, world.read)).toBe(true)
      expect(bodyClear([position[0], y - .1, position[2]], world.read)).toBe(false)
      expect(station!.atLanding(position)).toBe(true)
    }
    const cells = [...world.dock.constructionBlocks()]
    expect(cells.length).toBeGreaterThan(500)
    layouts.add(JSON.stringify(cells))
    const again = new Terrain(seed, GENERATOR_VERSION, 512, 'oval', 'prismenhain')
    expect([...again.dock.constructionBlocks()]).toEqual(cells)
  }
  expect(layouts.size).toBe(8)
})
