import { expect, test } from 'vitest'
import { blocks, isCreativeMaterial } from '../src/blocks/catalog'
import { IslandSimulation, SIMULATION_STEP } from '../src/game/island-simulation'
import { BlockPlacement } from '../src/game/interaction/block-placement'
import { bodyInLava } from '../src/game/player'
import { Session } from '../src/game/session'
import { Block } from '../src/world/block-ids'
import { AREA, SIZE, chunkOf, columnIndex, localOf, type Vec3 } from '../src/world/grid'
import { flowingLava, LAVA_STRENGTH, lavaStrength } from '../src/world/lava-level'
import { meshColumn, type SectionMesh } from '../src/world/mesher'
import { raycast } from '../src/world/raycast'
import { WATER_STRENGTH, flowingWater, waterStrength } from '../src/world/water-level'
import { World, validPackedDelta } from '../src/world/world'

const cavity: readonly Vec3[] = [[-1, 8, 8], [-1, 7, 8], [-1, 6, 8], [-1, 5, 8], [0, 5, 8], [1, 5, 8]]

function channel(world: World, cx: number, air: readonly Vec3[] = cavity, lava?: Vec3) {
  const data = new Uint16Array(AREA * SIZE).fill(Block.Stone)
  for (const [x, y, z] of air) {
    if (chunkOf(x) === cx) data[columnIndex(localOf(x), y, z)] = Block.Air
  }
  if (lava && chunkOf(lava[0]) === cx) data[columnIndex(localOf(lava[0]), lava[1], lava[2])] = Block.Lava
  world.acceptData(cx, 0, world.request(cx, 0).revision, data, null)
  return data
}

function advance(simulation: IslandSimulation, ticks: number, occupied = (_cell: Vec3) => false) {
  for (let t = 0; t < ticks; t++) simulation.advance(SIMULATION_STEP, occupied)
}

test('lava falls slowly, resumes across a streamed seam and keeps its quantity in a saved world', () => {
  const world = new World('lava', 'seed')
  channel(world, -1, cavity, [-1, 8, 8])
  const simulation = new IslandSimulation(world)
  advance(simulation, 16)
  expect(world.baseAt(-1, 8, 8)).toBe(Block.Lava)
  advance(simulation, 1)
  expect(world.baseAt(-1, 7, 8)).toBe(flowingLava(LAVA_STRENGTH))
  expect(world.baseAt(-1, 6, 8)).toBe(Block.Air)
  advance(simulation, 90)
  expect(world.baseAt(-1, 5, 8)).toBe(flowingLava(LAVA_STRENGTH))

  channel(world, 0)
  advance(simulation, 180)
  const volume = cavity.map(cell => lavaStrength(world.baseAt(...cell)))
  expect(volume.reduce((a, b) => a + b)).toBe(LAVA_STRENGTH)
  expect(volume.at(-1)).toBeGreaterThan(0)
  expect(world.snapshot().every(validPackedDelta)).toBe(true)
  const restored = new World('lava', 'seed', world.snapshot())
  channel(restored, 0)
  channel(restored, -1, cavity, [-1, 8, 8])
  expect(cavity.map(cell => lavaStrength(restored.baseAt(...cell)))).toEqual(volume)
})

test.each([
  [Block.Lava, WATER_STRENGTH, Block.Obsidian],
  [flowingLava(3), WATER_STRENGTH, Block.Basalt],
  [flowingLava(3), 12, Block.Stone],
])('lava %d cools against a neighboring water level of %d', (lava, water, expected) => {
  const world = new World('quench', 'seed')
  channel(world, -1)
  channel(world, 0)
  world.set(-1, 5, 8, lava)
  world.writeFlow(0, 5, 8, flowingWater(water))
  advance(new IslandSimulation(world), 1)
  expect(world.baseAt(-1, 5, 8)).toBe(expected)
  expect(waterStrength(world.voxelAt(0, 5, 8))).toBe(water)
})

test('a short water pulse is remembered and cooling waits until the solid cell is clear', () => {
  const world = new World('cooling', 'seed')
  channel(world, -1)
  channel(world, 0)
  world.set(-1, 5, 8, flowingLava(2))
  world.writeFlow(0, 5, 8, flowingWater(2))
  world.writeFlow(0, 5, 8, Block.Air)
  const simulation = new IslandSimulation(world)
  advance(simulation, 80, cell => cell[0] === -1 && cell[1] === 5)
  expect(world.baseAt(-1, 5, 8)).toBe(flowingLava(2))
  advance(simulation, 1)
  expect(world.baseAt(-1, 5, 8)).toBe(Block.Stone)
})

test('placing water on the aimed lava cell uses the normal creative interaction', () => {
  const session = new Session('place', 'Test', 'seed', 'free')
  channel(session.world, -1)
  session.world.set(-1, 5, 8, Block.Lava)
  session.assign(session.selected, Block.Water)
  const hit = raycast([-.5, 5.5, 8.5], [0, -1, 0], session.world.read)!
  const placement = new BlockPlacement(session, { notice: () => {} })
  expect(hit.block).toBe(Block.Lava)
  expect(placement.apply(placement.plan(hit))).toBe(true)
  expect(session.world.baseAt(-1, 5, 8)).toBe(Block.Obsidian)
})

test('lava poured into water pushes the existing volume into free space', () => {
  const world = new World('pour', 'seed')
  channel(world, -1)
  world.set(-1, 5, 8, Block.Water)
  expect(world.set(-1, 5, 8, Block.Lava)).toBe(true)
  expect(world.baseAt(-1, 5, 8)).toBe(Block.Obsidian)
  expect(waterStrength(world.voxelAt(-1, 6, 8))).toBe(WATER_STRENGTH)
})

test('lava movement and solidification replicate through block events before neighbor data arrives', () => {
  const host = new World('host', 'seed')
  const replica = new World('host', 'seed', [], undefined, false)
  channel(host, -1)
  channel(host, 0)
  channel(replica, -1)
  const changes: number[] = []
  host.onBlockChange = change => {
    if (change.kind === 'lava') changes.push(change.block)
    replica.applyRemote(...change.cell, change.block)
  }
  host.set(-1, 5, 8, Block.Lava)
  const simulation = new IslandSimulation(host)
  advance(simulation, 17)
  expect(changes).toContain(flowingLava(4))
  channel(replica, 0)
  expect(replica.baseAt(0, 5, 8)).toBe(host.baseAt(0, 5, 8))
  host.writeFlow(1, 5, 8, flowingWater(WATER_STRENGTH))
  advance(simulation, 1)
  expect(replica.baseAt(0, 5, 8)).toBe(Block.Basalt)
  expect(changes.at(-1)).toBe(Block.Basalt)
})

function seamHeights(sections: SectionMesh[], edge: number) {
  const land = sections[0].land!
  const heights: number[] = []
  for (let i = 0; i < land.positions.length; i += 3) {
    if (land.positions[i] === edge && land.normals[i + 1] === 1) heights.push(land.positions[i + 1])
  }
  return heights
}

test('neighboring lava meshes share the same lowered surface and shallow lava only hurts on contact', () => {
  const west = new Uint16Array(AREA * SIZE), east = new Uint16Array(AREA * SIZE)
  west[columnIndex(15, 5, 8)] = Block.Lava
  east[columnIndex(0, 5, 8)] = flowingLava(2)
  expect(seamHeights(meshColumn(west, [undefined, east], -1, 0, 256), SIZE)).toEqual([5.625, 5.625])
  expect(seamHeights(meshColumn(east, [west], 0, 0, 256), 0)).toEqual([5.625, 5.625])
  const read = (x: number, y: number, z: number) => x === 0 && y === 5 && z === 8 ? flowingLava(2) : Block.Air
  expect(bodyInLava([.5, 5.4, 8.5], read)).toBe(false)
  expect(bodyInLava([.5, 5.2, 8.5], read)).toBe(true)
  expect(blocks[flowingLava(2)].build).toBe(false)
  expect(isCreativeMaterial(flowingLava(2))).toBe(false)
})
