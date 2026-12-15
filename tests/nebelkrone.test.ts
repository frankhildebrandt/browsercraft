import { expect, test } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { recipes } from '../src/game/crafting'
import { IslandSimulation, SIMULATION_STEP } from '../src/game/island-simulation'
import { PlayerController, bodyClear } from '../src/game/player'
import { makeSurfaces } from '../src/render/materials'
import { architectureStates } from '../src/world/architecture-blocks'
import { Block, Item } from '../src/world/block-ids'
import { islandBiome } from '../src/world/biomes'
import { GENERATOR_VERSION, RIFT_GENERATOR_VERSION, chunkOf } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'
import { timeForSky } from '../src/world/night-sky'
import { seedHash } from '../src/world/noise'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import sunkenCrypt from '../src/world/prefabs/island/definitions/nebelkrone/crypt'
import suspendedAbbey from '../src/world/prefabs/island/definitions/nebelkrone/suspended-abbey'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { faceTile } from '../src/world/tiles'
import { Terrain } from '../src/world/terrain'
import { IslandWeather, WEATHER_PHASE } from '../src/world/weather'
import { World } from '../src/world/world'

const seed = 'nebelkrone:Glockenmoor 1'
const dense = seed + '~reich'

function groundWorld() { return new World('moor', dense, [], undefined, true, undefined, 512, 'oval') }

function loadAround(world: World, prefab: IslandPrefab) {
  for (let cz = chunkOf(prefab.minZ - 3); cz <= chunkOf(prefab.maxZ + 3); cz++) {
    for (let cx = chunkOf(prefab.minX - 3); cx <= chunkOf(prefab.maxX + 3); cx++) {
      world.acceptData(cx, cz, world.request(cx, cz).revision, world.terrain.generate(cx, cz))
    }
  }
}

function moveAlong(world: World, start: Vec3, target: Vec3, seconds: number) {
  const player = new PlayerController({ position: start, yaw: Math.atan2(start[0] - target[0], start[2] - target[2]), pitch: 0 }, world.read)
  const [x, , z] = target
  for (let i = 0; i < seconds * 60 && Math.hypot(player.pose.position[0] - x, player.pose.position[2] - z) > .3; i++) {
    player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
  }
  return player.pose.position
}

const centered = ([x, y, z]: Vec3): Vec3 => [x + .5, y, z + .5]

test('Nebelkrone can be discovered normally and keeps starter resources available', () => {
  expect(islandBiome(seed, GENERATOR_VERSION)).toBe('nebelkrone')
  expect(islandBiome(seed, RIFT_GENERATOR_VERSION)).not.toBe('nebelkrone')
  expect(Array.from({ length: 450 }, (_, index) => islandBiome(`Nebelreise ${index}`, GENERATOR_VERSION))).toContain('nebelkrone')
  const terrain = new Terrain(dense, undefined, 512, 'oval')
  const start = [terrain.generate(0, 0), terrain.generate(-1, 0), terrain.generate(0, -1), terrain.generate(-1, -1)]
  for (const block of [Block.AshenMoor, Block.GraveShale, Block.Stone, Block.BrownCoal, Block.EbonyLog, Block.MistBerryBramble]) {
    expect(start.some(cells => cells.includes(block)), blocks[block].name).toBe(true)
  }
  for (let i = 0; i < 5; i++) {
    const small = new Terrain(`nebelkrone:Glockenmoor ${i}~reich`, undefined, 256, 'oval')
    expect(small.prefabs.some(p => p.design.id.startsWith('nebelkrone-'))).toBe(true)
  }
  expect(new Terrain(seed + '~wild', undefined, 512, 'oval').prefabs).toHaveLength(0)
})

test('the elevated abbey holds after gravity settles, and its staircase can be walked without flight', () => {
  const world = groundWorld()
  const landmarks = islandPrefabCatalog.regionalFor('nebelkrone')
  const features = world.terrain.prefabs.filter(p => p.design.landmark && landmarks.includes(p.design))
  expect(features.every(p => p.design.id.startsWith('nebelkrone-'))).toBe(true)
  expect(features.map(p => p.design.family).sort()).toEqual(['necropolis-abbey', 'necropolis-crypt', 'necropolis-ossuary', 'necropolis-watch'])
  const abbey = features.find(p => p.design.family === 'necropolis-abbey')!
  loadAround(world, abbey)
  const simulation = new IslandSimulation(world)
  for (let tick = 0; tick < 120; tick++) simulation.advance(SIMULATION_STEP, () => false)
  expect([...abbey.overview()].filter(([, block]) => block === Block.Witchglass)
    .every(([cell]) => world.voxelAt(...cell) === Block.Witchglass)).toBe(true)
  const deck = Number(abbey.configuration.get('Höhe der Galerie'))
  const highest = abbey.world(0, deck, 0)
  expect(world.read(...highest)).toBe(Block.RunePavement)
  expect(world.read(...abbey.world(0, deck - 3, 0))).toBe(Block.Air)
  const steps = [...abbey.overview()].filter(([cell, block]) =>
    block >= Block.CryptStairs && block <= Block.CryptStairs + 3 &&
    [0, 2].every(axis => cell[axis] === abbey.world(0, 0, abbey.length + 1 + (deck + abbey.y - cell[1]))[axis]))
    .sort(([a], [b]) => a[1] - b[1])
  const start = centered([steps[0][0][0], steps[0][0][1] + 1, steps[0][0][2]])
  const target = centered([highest[0], highest[1] + 1, highest[2]])
  expect(bodyClear(start, world.read)).toBe(true)
  const arrived = moveAlong(world, start, target, 18)
  expect(arrived[1]).toBeCloseTo(target[1])
  expect(Math.hypot(arrived[0] - target[0], arrived[2] - target[2])).toBeLessThan(.4)

  const colors = new Set<number>()
  const chests: Vec3[] = []
  for (const [cell, block] of abbey.overview()) {
    const window = architectureStates.get(block)?.block
    if (window?.form === 'window') colors.add(window.tint!)
    if (block === Block.Chest) chests.push(cell)
  }
  expect(colors.size).toBeGreaterThanOrEqual(3)
  expect(chests.length).toBeGreaterThanOrEqual(2)
  expect(chests.every(cell => world.read(...cell) === Block.Chest)).toBe(true)
})

test('the crypt stairs lead to a dry, illuminated chamber carved below grade', () => {
  const world = groundWorld()
  const crypt = world.terrain.prefabs.find(p => p.design.family === 'necropolis-crypt')!
  loadAround(world, crypt)
  const depth = Number(crypt.configuration.get('Treppenabstieg'))
  const threshold = centered(crypt.world(0, 4, crypt.length + 1))
  const target = centered(crypt.world(0, -depth, -crypt.length + 2))
  const arrived = moveAlong(world, threshold, target, 14)
  expect(arrived[1]).toBeCloseTo(target[1])
  expect(Math.hypot(arrived[0] - target[0], arrived[2] - target[2])).toBeLessThan(.4)
  expect(world.submerged(...target)).toBe(false)
  const chest = crypt.world(0, -depth, -crypt.length + 1)
  expect(world.read(...chest)).toBe(Block.Chest)
  expect(world.chests.read(chest).count(Item.Crystal)).toBeGreaterThan(0)
  expect(world.read(...crypt.world(2, -depth + 2, -crypt.length + 1))).toBe(Block.Witchglass)
})

test('crypt seeds vary the burial chambers, access and glazing without changing the main passage', () => {
  const counts = new Set<number>()
  const rooms = new Set<string | number | undefined>()
  const colors = new Set<string | number | undefined>()
  const conditions = new Set<string | number | undefined>()
  for (let seed = 0; seed < 36; seed++) {
    const p = new IslandPrefab(sunkenCrypt, [44, 62, -32], seedHash(`Crypt ${seed}`),
      prefabPalette('nebelkrone', sunkenCrypt, seed), () => 60, undefined, seed % 4)
    const depth = Number(p.configuration.get('Treppenabstieg'))
    const count = Number(p.configuration.get('Räume'))
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const firstRoom = -p.length + 3
    counts.add(count)
    rooms.add(p.configuration.get('Seitenkammern'))
    colors.add(p.configuration.get('Glasfarbe'))
    conditions.add(p.configuration.get('Erhaltung'))
    expect(p.accessPoints).toHaveLength(1)
    expect(at(0, -depth, firstRoom)).toBe(Block.Air)
    const doors = [-4, 4].filter(x => at(x, -depth, firstRoom) === Block.Air)
    expect(doors).toHaveLength(count - 2)
    for (const x of doors) {
      expect(at(x, -depth + 1, firstRoom)).toBe(Block.Air)
      expect(at(Math.sign(x) * 3, -depth, firstRoom)).toBe(Block.Air)
      expect(architectureStates.get(at(x, -depth + 2, firstRoom + 1)!)?.block.tint).not.toBeUndefined()
    }
    expect(p.chests).toHaveLength(count - 1)
  }
  expect(counts).toEqual(new Set([2, 3, 4]))
  expect(rooms.size).toBe(4)
  expect(colors.size).toBe(3)
  expect(conditions.size).toBe(2)
})

test('abbey seeds move the rooms and select different room counts, proportions and preservation', () => {
  const palette = prefabPalette('nebelkrone', suspendedAbbey, 0)
  const build = (seed: number) => new IslandPrefab(suspendedAbbey, [0, 45, 0], seedHash(`Abtei ${seed}`), palette, () => 43, undefined, seed % 4)
  const abbeys = Array.from({ length: 32 }, (_, i) => build(i))
  const configurations = (key: string) => new Set(abbeys.map(abbey => abbey.configuration.get(key)))
  expect(configurations('Seitenräume')).toEqual(new Set([2, 3, 4, 5]))
  expect(configurations('Halbe Breite des Langhauses').size).toBe(3)
  expect(configurations('Traufhöhe').size).toBe(3)
  expect(configurations('Reliquienkammer').size).toBeGreaterThan(3)
  expect(configurations('Erhaltungszustand').size).toBe(3)
  for (const abbey of abbeys) {
    const deck = Number(abbey.configuration.get('Höhe der Galerie'))
    const wall = Number(abbey.configuration.get('Halbe Breite des Langhauses'))
    const rear = abbey.length - 4
    const doors = [-wall, wall].flatMap(x => [-rear, 0, rear].map(z => ({ x, z,
      block: abbey.writtenBlock(abbey.world(x, deck + 1, z)) })))
      .filter(({ block }) => block !== undefined && (block === Block.Air || architectureStates.get(block)?.block.form === 'gate'))
    expect(doors).toHaveLength(Number(abbey.configuration.get('Seitenräume')))
    for (const { x, z } of doors) {
      expect(abbey.writtenBlock(abbey.world(x, deck + 2, z))).toBe(Block.Air)
      expect(abbey.writtenBlock(abbey.world(x, deck, z))).toBe(Block.CryptMasonry)
    }
    expect(doors.filter(({ block }) => block !== Block.Air)).toHaveLength(1)
  }
  expect([...abbeys[7].overview()]).toEqual([...build(7).overview()])
})

test('materials and the shared island clock resolve the new visual presets', () => {
  const surfaces = makeSurfaces()
  for (const block of [Block.CryptMasonry, Block.OssuaryRelief, Block.Witchglass, Block.ArcadePier, Block.RunePavement, Block.CryptStairs]) {
    expect(surfaces[faceTile(block, 1)]).toBeDefined()
    expect(recipes.find(recipe => recipe.result.id === block)?.station).toBe('bench')
  }
  expect(blocks[Block.MistBerryBramble].drop).toBe(Item.MistBerries)
  expect(blocks[Block.Witchglass].light?.reach).toBe(16)
  expect(recipes.find(recipe => recipe.result.id === Block.CryptLantern)?.station).toBe('bench')
  expect(blocks[Block.CryptLantern].useReplacement).toBe(Block.LitCryptLantern)
  expect(blocks[Block.LitCryptLantern].useReplacement).toBe(Block.CryptLantern)
  expect(blocks[Block.LitCryptLantern].light?.particles?.motion).toBe('mist')
  const world = new IslandWeather(seed, 'nebelkrone')
  const peer = new IslandWeather(seed, 'nebelkrone')
  const frames = Array.from({ length: 190 }, (_, i) => {
    const clock = WEATHER_PHASE * i + 23
    const day = i % 2 ? 114 : 360
    const snapshot = world.sample(clock, day)
    expect(snapshot).toEqual(peer.sample(clock, day))
    return snapshot
  })
  expect(frames.some(frame => frame.label.includes('Grabdunst') && frame.fog > .65)).toBe(true)
  expect(frames.some(frame => frame.effect.id === 'wisps')).toBe(true)
  expect(frames.map(frame => frame.sky.effect)).toEqual(expect.arrayContaining(['graveSky', 'eclipse']))
  world.skyOverride = 'eclipse'
  expect(world.sample(0, timeForSky(360, 'eclipse')).sky).toMatchObject({ effect: 'eclipse', strength: 1 })
})
