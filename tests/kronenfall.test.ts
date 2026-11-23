import { expect, test } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { recipes } from '../src/game/crafting'
import { IslandSimulation, SIMULATION_STEP } from '../src/game/island-simulation'
import { PlayerController, bodyClear } from '../src/game/player'
import { makeSurfaces } from '../src/render/materials'
import { architectureStates } from '../src/world/architecture-blocks'
import { Block, Item } from '../src/world/block-ids'
import { islandBiome } from '../src/world/biomes'
import { GENERATOR_VERSION, STEPPE_GENERATOR_VERSION, chunkOf } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'
import { WATERLINE } from '../src/world/ocean'
import type { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { Terrain } from '../src/world/terrain'
import { faceTile } from '../src/world/tiles'
import { RIVER_WATER, isWater } from '../src/world/water-level'
import { World } from '../src/world/world'

const seed = 'kronenfall:Dornmark 0'
const dense = seed + '~reich'
const centered = ([x, y, z]: Vec3): Vec3 => [x + .5, y, z + .5]

function openWorld() { return new World('crown', dense, [], undefined, true, undefined, 768, 'oval') }

function load(world: World, cx: number, cz: number) {
  const column = world.request(cx, cz)
  if (!column.data) world.acceptData(cx, cz, column.revision, world.terrain.generate(cx, cz))
}

function loadFeature(world: World, feature: IslandPrefab) {
  for (let z = chunkOf(feature.minZ - 3); z <= chunkOf(feature.maxZ + 3); z++) {
    for (let x = chunkOf(feature.minX - 3); x <= chunkOf(feature.maxX + 3); x++) load(world, x, z)
  }
}

function moveAlong(world: World, start: Vec3, target: Vec3) {
  const [x, , z] = target
  const player = new PlayerController({ position: start, yaw: Math.atan2(start[0] - x, start[2] - z), pitch: 0 },
    world.read, world.submerged)
  for (let i = 0; i < 660 && Math.hypot(player.pose.position[0] - x, player.pose.position[2] - z) > .3; i++) {
    player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
  }
  return player.pose.position
}

test('Kronenfall is discoverable and keeps dry starter ground, food, stone and wood', () => {
  expect(islandBiome(seed, GENERATOR_VERSION)).toBe('kronenfall')
  expect(islandBiome(seed, STEPPE_GENERATOR_VERSION)).not.toBe('kronenfall')
  expect(Array.from({ length: 460 }, (_, index) => islandBiome(`Kronenfahrt ${index}`, GENERATOR_VERSION))).toContain('kronenfall')
  const terrain = new Terrain(seed + '~wild', undefined, 768, 'oval')
  expect(terrain.prefabs).toHaveLength(0)
  expect(terrain.surface(0, 0)).toBeGreaterThan(WATERLINE)
  const start = [terrain.generate(-1, -1), terrain.generate(0, -1), terrain.generate(-1, 0), terrain.generate(0, 0)]
  for (const id of [Block.CrownLimestone, Block.Stone, Block.BrownCoal, Block.MapleLog, Block.GreyBarleyPatch]) {
    expect(start.some(column => column.includes(id)), blocks[id].name).toBe(true)
  }
  const surfaces = new Set<number>()
  for (let z = -96; z <= 96; z += 8) {
    for (let x = -96; x <= 96; x += 8) surfaces.add(terrain.sampleSurface(x, z)[1])
  }
  expect(surfaces.has(Block.FallowTurf) && surfaces.has(Block.GloomClay)).toBe(true)
  for (let i = 0; i < 5; i++) {
    const small = new Terrain(`kronenfall:Dornmark ${i}~reich`, undefined, 256, 'oval')
    expect(small.prefabs.some(p => p.design.family === 'crown-shrine')).toBe(true)
  }
})

test('the fallow valleys include a flowing river reaching the sea and protect the harbour', () => {
  const world = openWorld()
  const river = world.terrain.rivers[0]
  expect(river.points.length).toBeGreaterThan(4)
  const [x, y, z] = river.points[1]
  expect(y).toBeGreaterThan(WATERLINE)
  expect(river.points.at(-1)?.[1]).toBe(WATERLINE)
  load(world, chunkOf(x), chunkOf(z))
  expect(world.voxelAt(x, y, z)).toBe(RIVER_WATER)
  const spawn = world.dock.position
  load(world, chunkOf(spawn[0]), chunkOf(spawn[2]))
  expect(bodyClear(spawn, world.read)).toBe(true)
})

test('a dense seed builds six grounded landmarks with a walkable gate and chapel', () => {
  const world = openWorld()
  const landmarks = world.terrain.prefabs.filter(p => p.design.family.startsWith('crown-'))
  expect(landmarks.map(p => p.design.family).sort()).toEqual([
    'crown-chapel', 'crown-cistern', 'crown-farm', 'crown-fort', 'crown-shrine', 'crown-toll',
  ])
  for (const feature of landmarks) loadFeature(world, feature)
  const simulation = new IslandSimulation(world)
  for (let i = 0; i < 120; i++) simulation.advance(SIMULATION_STEP, () => false)
  const fort = landmarks.find(p => p.design.family === 'crown-fort')!
  for (let z = -fort.length + 7; z <= fort.length + 2; z++) {
    expect(bodyClear(centered(fort.world(0, 1, z)), world.read), `gate or hall at ${z}`).toBe(true)
  }
  const gateStart = Array.from({ length: 12 }, (_, step) => fort.world(0, -step, fort.length + 3 + step))
    .filter(cell => architectureStates.get(world.voxelAt(...cell))?.block.id === Block.CrownStairs).at(-1)!
  const road = centered([gateStart[0], gateStart[1] + 1, gateStart[2]])
  const inside = centered(fort.world(0, 1, fort.length - 2))
  const arrived = moveAlong(world, road, inside)
  expect(arrived[1]).toBeCloseTo(inside[1])
  expect(Math.hypot(arrived[0] - inside[0], arrived[2] - inside[2])).toBeLessThan(.4)
  expect(world.voxelAt(...fort.world(0, 2, -fort.length + 3))).toBe(Block.ThronePlinth)
  const chapel = landmarks.find(p => p.design.family === 'crown-chapel')!
  for (let z = -chapel.length + 4; z <= chapel.length + 2; z++) {
    expect(bodyClear(centered(chapel.world(0, 1, z)), world.read), `chapel aisle at ${z}`).toBe(true)
  }
  const glass = [...chapel.overview()].filter(([, id]) => architectureStates.get(id)?.block.id === Block.PilgrimWindow)
  expect(glass.length).toBeGreaterThan(25)
  expect(glass.every(([cell, id]) => world.voxelAt(...cell) === id)).toBe(true)
  const farm = landmarks.find(p => p.design.family === 'crown-farm')!
  expect([...farm.overview()].filter(([, id]) => id === Block.GreyBarleyPatch).every(([cell]) =>
    world.voxelAt(...cell) === Block.GreyBarleyPatch)).toBe(true)
})

test('the cistern can be entered by stairs and its shallow water stays within the basin', () => {
  const world = openWorld()
  const cistern = world.terrain.prefabs.find(p => p.design.family === 'crown-cistern')!
  loadFeature(world, cistern)
  const simulation = new IslandSimulation(world)
  for (let i = 0; i < 120; i++) simulation.advance(SIMULATION_STEP, () => false)
  const depth = Number(cistern.configuration.get('Kellertiefe'))
  const target = centered(cistern.world(0, -depth, -cistern.length + 3))
  const start = centered(cistern.world(0, 1, cistern.length + 1))
  expect(bodyClear(start, world.read)).toBe(true)
  const arrived = moveAlong(world, start, target)
  expect(arrived[1]).toBeCloseTo(target[1])
  expect(Math.hypot(arrived[0] - target[0], arrived[2] - target[2])).toBeLessThan(.4)
  expect(world.submerged(...target)).toBe(false)
  expect(isWater(world.voxelAt(...cistern.world(4, -depth, -3)))).toBe(true)
})

test('the original motifs, window states and lantern have local assets and workbench recipes', () => {
  const surfaces = makeSurfaces()
  for (const id of [Block.CrownAshlar, Block.MossedAshlar, Block.CrownPaving, Block.BrambleRelief, Block.WardLantern,
    Block.PilgrimWindow, Block.CrownStairs]) {
    expect(surfaces[faceTile(id, 1)]).toBeDefined()
    expect(recipes.find(recipe => recipe.result.id === id)?.station).toBe('bench')
  }
  expect(surfaces[faceTile(Block.WardLantern, 1)].emission.some(pixel => pixel > 100)).toBe(true)
  expect(blocks[Block.GreyBarleyPatch].drop).toBe(Item.GreyBarley)
})
