import { expect, test } from 'vitest'
import { Vector3 } from 'three'
import { blocks } from '../src/blocks/catalog'
import { bodyClear } from '../src/game/player'
import { itemInfo } from '../src/items/catalog'
import { recipes } from '../src/items/recipes'
import { makeSurfaces } from '../src/render/materials'
import { Precipitation } from '../src/render/precipitation'
import { Block, Item } from '../src/world/block-ids'
import { islandBiome } from '../src/world/biomes'
import { AREA, FJORD_GENERATOR_VERSION, GENERATOR_VERSION, chunkOf, columnIndex, localOf, type Vec3 } from '../src/world/grid'
import { WATERLINE } from '../src/world/ocean'
import { faceTile } from '../src/world/tiles'
import { Terrain } from '../src/world/terrain'
import { timeForSky } from '../src/world/night-sky'
import { IslandWeather, blendWeather, clearWeather } from '../src/world/weather'
import { World } from '../src/world/world'

const seed = 'rotbruch:Schlackentor 5'
const terrainFor = (density: string) => new Terrain(`${seed}~${density}`, undefined, 1024, 'oval')

test('Rotbruch is selected by name and through expeditions in the new generator', () => {
  expect(islandBiome(seed, GENERATOR_VERSION)).toBe('rotbruch')
  expect(islandBiome(seed, FJORD_GENERATOR_VERSION)).not.toBe('rotbruch')
  expect(Array.from({ length: 500 }, (_, index) => islandBiome(`Glutreise ${index}`, GENERATOR_VERSION))).toContain('rotbruch')
})

test('the canyon cuts real lava voxels inland and leaves the starter materials and ocean usable', () => {
  const terrain = terrainFor('wild')
  const rift = terrain.rift!
  const [x, z] = rift.point(0).map(Math.round)
  const lava = terrain.generate(chunkOf(x), chunkOf(z))
  expect(lava[columnIndex(localOf(x), rift.lavaY, localOf(z))]).toBe(Block.Lava)
  expect(lava[columnIndex(localOf(x), rift.lavaY - 1, localOf(z))]).toBe(Block.Obsidian)
  expect(terrain.waterlineAt(x, z)).toBeLessThan(rift.lavaY)
  expect(terrain.prefabs).toHaveLength(0)
  const start = [terrain.generate(0, 0), terrain.generate(-1, 0), terrain.generate(0, -1), terrain.generate(-1, -1)]
  for (const material of [Block.Stone, Block.BrownCoal, Block.AcaciaLog, Block.CinderThorn]) {
    expect(start.some(cells => cells.includes(material)), blocks[material].name).toBe(true)
  }
  expect(terrain.surface(0, 0)).toBeGreaterThan(WATERLINE)
  expect(terrain.surface(0, terrain.maxZ - 1)).toBeLessThanOrEqual(WATERLINE)
})

test('the surveyed bridge is traversable across chunk seams and keeps a lava gap underneath', () => {
  const world = new World('bridge', `${seed}~reich`, [], GENERATOR_VERSION, true, undefined, 1024, 'oval', 'rotbruch')
  const { terrain } = world
  const features = terrain.prefabs.filter(p => p.design.id.startsWith('rift-'))
  expect(features.map(p => p.design.family).sort()).toEqual(['rift-crossing', 'rift-fort', 'rift-kilns', 'rift-needle', 'rift-quarry'])
  const bridge = features.find(p => p.fit)!
  const length = bridge.fit!.halfLength
  for (let cz = chunkOf(bridge.minZ) - 1; cz <= chunkOf(bridge.maxZ) + 1; cz++) {
    for (let cx = chunkOf(bridge.minX) - 1; cx <= chunkOf(bridge.maxX) + 1; cx++) {
      world.acceptData(cx, cz, world.request(cx, cz).revision, terrain.generate(cx, cz))
    }
  }
  for (let z = -length; z <= length; z++) {
    const at = bridge.world(0, 0, z)
    const position: Vec3 = [at[0] + .5, at[1] + 1, at[2] + .5]
    expect(world.read(...at)).toBe(Block.ScorchedKeystone)
    expect(bodyClear(position, world.read)).toBe(true)
  }
  for (const end of [-length - 1, length + 1]) {
    const [x, , z] = bridge.world(0, 0, end)
    expect(Math.abs(terrain.surface(x, z) - bridge.y)).toBeLessThanOrEqual(2)
  }
  expect(world.voxelAt(bridge.x, terrain.rift!.lavaY, bridge.z)).toBe(Block.Lava)
  expect(terrainFor('vereinzelt').prefabs.filter(p => p.design.id.startsWith('rift-')).length).toBe(1)
})

test('the dust preset is dry and the materials have working items, textures and workbench recipes', () => {
  const weather = new IslandWeather(seed, 'rotbruch')
  weather.setOverride('dust')
  expect(weather.sample(100)).toMatchObject({ rain: 0, snow: 0, fog: .55, wind: .93 })
  expect(blocks[Block.CinderThorn].drop).toBe(Item.CinderPods)
  expect(itemInfo(Item.CinderPods)).toMatchObject({ name: 'Glutdornschoten' })
  const surfaces = makeSurfaces()
  for (const id of [Block.SlagBrick, Block.ScorchedKeystone, Block.SulfurGlass]) {
    expect(surfaces[faceTile(id, 1)]).toBeDefined()
    expect(recipes.find(recipe => recipe.result.id === id)?.station).toBe('bench')
  }
  expect(surfaces[faceTile(Block.SulfurGlass, 1)].emission.some(value => value > 100)).toBe(true)
})

test('ash storms, dry lightning and volcanic skies follow the same phase clock for every player', () => {
  const first = new IslandWeather(seed, 'rotbruch'), second = new IslandWeather(seed, 'rotbruch')
  for (const clock of [95, 96, 100, 141, 960, 1234]) expect(second.sample(clock)).toEqual(first.sample(clock))
  const skyCycle = Array.from({ length: 24 }, (_, day) => [120, 360].map(time => first.sample(day * 480 + time, time).sky.effect)).flat()
  expect(skyCycle).toContain('sulfurSky')
  expect(skyCycle).toContain('emberNight')
  first.setOverride('dryStorm')
  first.skyOverride = 'sulfurSky'
  const day = first.sample(120, timeForSky(360, 'sulfurSky'))
  expect(day).toMatchObject({ ash: .72, embers: .76, rain: 0, storms: .76, sky: { effect: 'sulfurSky', strength: 1 } })
  expect(day.label).toBe('Glutgewitter · Schwefelhimmel')
  expect(blendWeather(clearWeather, day, .5)).toMatchObject({ ash: .36, embers: .38, wetness: 0 })
  first.skyOverride = 'emberNight'
  const night = first.sample(360, timeForSky(120, 'emberNight'))
  expect(night.sky).toMatchObject({ effect: 'emberNight', strength: 1 })
})

test('embers pick exposed lava from the real world and switch off when it is covered', () => {
  const world = new World('embers', `${seed}~wild`, [], GENERATOR_VERSION, true, undefined, 1024, 'oval', 'rotbruch')
  const column = new Uint16Array(AREA * 64)
  column[columnIndex(2, 42, 2)] = Block.Lava
  world.acceptData(0, 0, world.request(0, 0).revision, column)
  const precipitation = new Precipitation()
  const [, , ash, embers] = precipitation.meshes
  const eye = new Vector3(3, 48, 3)
  const climate = new IslandWeather('rotbruch:Funkenprobe', 'rotbruch')
  climate.effectOverride = 'embers'
  const frame = { ...climate.sample(10, 120), ash: .5 }
  precipitation.update(eye, 10, 10, 0, 0, frame, 1, true, false, world, false, true)
  expect(ash.visible && embers.visible).toBe(true)
  expect(world.set(2, 43, 2, Block.Stone)).toBe(true)
  precipitation.update(eye, 11, 11, 0, 0, { ...frame, ash: 0 }, 1, true, false, world, false, true)
  expect(ash.visible || embers.visible).toBe(false)
})
