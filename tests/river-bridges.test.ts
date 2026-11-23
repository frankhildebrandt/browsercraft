import { expect, test, vi } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { Block } from '../src/world/block-ids'
import { ALPINE_HORNS_GENERATOR_VERSION, AREA, SIZE, cellIndex, chunkOf, columnIndex, localOf, type Vec3 } from '../src/world/grid'
import { meshColumn } from '../src/world/mesher'
import { WATERLINE } from '../src/world/ocean'
import { Terrain } from '../src/world/terrain'
import { packBlockDelta, packFlowDelta } from '../src/world/voxel-delta'
import { RIVER_WATER, WATER_STRENGTH, flowingWater, waterStrength } from '../src/world/water-level'
import { World } from '../src/world/world'

const alpine = () => new Terrain('alpen:Drei-Gipfel', ALPINE_HORNS_GENERATOR_VERSION, 1024, 'archipelago', 'alpen')
const riverIsland = () => new Terrain('alpen:Hochgrat', undefined, 768, 'wild', 'alpen')

test('a generated torrent carries voxel water downhill into the sea', () => {
  const terrain = alpine()
  const [river] = terrain.rivers
  expect(river.points.length).toBeGreaterThan(6)
  expect(river.points[0][1]).toBeGreaterThan(WATERLINE + 20)
  expect(river.points.at(-1)?.[1]).toBe(WATERLINE)
  for (let i = 1; i < river.points.length; i++) {
    const [x, y, z] = river.points[i]
    const [px, py, pz] = river.points[i - 1]
    expect(y).toBeLessThanOrEqual(py)
    const samples = Math.ceil(Math.hypot(x - px, z - pz))
    for (let j = 0; j <= samples; j++) {
      const bx = Math.round(px + (x - px) * j / samples), bz = Math.round(pz + (z - pz) * j / samples)
      expect(terrain.surface(bx, bz)).toBeLessThan(terrain.waterlineAt(bx, bz))
    }
  }
  const [x, y, z] = river.points[1]
  const data = terrain.generate(chunkOf(x), chunkOf(z))
  expect(data[columnIndex(localOf(x), y, localOf(z))]).toBe(RIVER_WATER)
  expect(terrain.sampleSurface(x, z)).toEqual([y, Block.Water])
  expect(alpine().rivers.map(channel => channel.points)).toEqual(terrain.rivers.map(channel => channel.points))
})

function riverWorld(authoritative = true, deltas: number[] = []) {
  return new World('river', 'alpen:Drei-Gipfel', deltas, ALPINE_HORNS_GENERATOR_VERSION, authoritative, undefined, 1024, 'archipelago', 'alpen')
}

function loadRiverCell(world: World, [x, , z]: Vec3) {
  const cx = chunkOf(x), cz = chunkOf(z)
  const { data, oceanFloor } = world.terrain.generateColumn(cx, cz)
  world.acceptData(cx, cz, world.request(cx, cz).revision, data, oceanFloor)
}

test('the river renders from source to sea without sustaining water updates', () => {
  const world = riverWorld()
  const river = world.terrain.rivers[0]
  const cells = [river.points[0], river.points[1], river.points.at(-1)!]
  for (const cell of cells) loadRiverCell(world, cell)
  for (const cell of cells) {
    expect(world.baseAt(...cell)).toBe(RIVER_WATER)
    expect(world.read(...cell)).toBe(Block.Water)
    expect(world.writeFlow(...cell, Block.Air)).toBe(false)
    world.water.wake(...cell)
  }
  for (let tick = 0; tick < 12; tick++) expect(world.water.advance(1 / 60)).toBe(false)
  const reads = vi.spyOn(world, 'baseAt')
  for (let tick = 0; tick < 180; tick++) world.water.advance(1 / 60)
  expect(reads).not.toHaveBeenCalled()
  reads.mockRestore()
  expect(world.snapshot()).toHaveLength(0)
  const [x, y, z] = cells[0]
  expect(world.submerged(x + .5, y + .2, z + .5)).toBe(true)
  expect(meshColumn(world.meshData(chunkOf(x), chunkOf(z))!, [], chunkOf(x), chunkOf(z), world.width)
    .some(section => section.water && y >= section.y && y < section.y + SIZE)).toBe(true)
})

test('a river tap fills a diversion, survives reload and can be sealed', () => {
  const world = riverWorld(), replica = riverWorld(false)
  const cell = world.terrain.rivers[0].points[1]
  const [x, , z] = cell
  loadRiverCell(world, cell)
  loadRiverCell(replica, cell)
  world.onBlockChange = ({ cell, block }) => replica.applyRemote(...cell, block)
  world.onFlow = (x, y, z, level) => replica.applyFlow(x, y, z, level)
  const floor = world.terrain.surface(x, z)
  const intake: Vec3 = [x, floor, z]
  const diversion: Vec3[] = [[x, floor - 1, z], [x, floor - 2, z], [x, floor - 3, z]]
  for (const tunnel of diversion) expect(world.set(...tunnel, Block.Air)).toBe(true)
  expect(world.set(...intake, Block.Air)).toBe(true)
  for (let tick = 0; tick < 15; tick++) world.water.advance(1 / 15)
  expect(world.voxelAt(...cell)).toBe(RIVER_WATER)
  for (const tunnel of [intake, ...diversion]) {
    expect(waterStrength(world.voxelAt(...tunnel))).toBe(WATER_STRENGTH)
    expect(replica.voxelAt(...tunnel)).toBe(world.voxelAt(...tunnel))
  }
  const reads = vi.spyOn(world, 'baseAt')
  world.water.advance(1 / 15)
  expect(reads).not.toHaveBeenCalled()
  reads.mockRestore()

  const restored = riverWorld(true, Array.from(world.snapshot()))
  loadRiverCell(restored, cell)
  expect(restored.voxelAt(...intake)).toBe(flowingWater(WATER_STRENGTH))
  expect(restored.set(...intake, Block.Stone)).toBe(true)
  for (const tunnel of diversion) expect(restored.writeFlow(...tunnel, Block.Air)).toBe(true)
  for (let tick = 0; tick < 15; tick++) restored.water.advance(1 / 15)
  for (const tunnel of diversion) expect(restored.voxelAt(...tunnel)).toBe(Block.Air)

  expect(restored.set(...intake, Block.Air)).toBe(true)
  for (let tick = 0; tick < 15; tick++) restored.water.advance(1 / 15)
  for (const tunnel of diversion) expect(waterStrength(restored.voxelAt(...tunnel))).toBe(WATER_STRENGTH)
  expect(restored.voxelAt(...cell)).toBe(RIVER_WATER)
})

test('a bank opening on a chunk seam starts flowing when the river column arrives', () => {
  const world = riverWorld()
  const river: Vec3 = [-1, 24, 8], intake: Vec3 = [0, 24, 8], channel: Vec3 = [1, 24, 8]
  const load = (cx: number, water: boolean) => {
    const data = new Uint16Array(AREA * SIZE * 2).fill(Block.Stone)
    if (water) data[columnIndex(localOf(river[0]), river[1], river[2])] = RIVER_WATER
    world.acceptData(cx, 0, world.request(cx, 0).revision, data, null)
  }
  load(0, false)
  expect(world.set(...channel, Block.Air)).toBe(true)
  expect(world.set(...intake, Block.Air)).toBe(true)
  expect(world.water.advance(1 / 15)).toBe(false)
  load(-1, true)
  for (let tick = 0; tick < 15; tick++) world.water.advance(1 / 15)
  expect(world.voxelAt(...river)).toBe(RIVER_WATER)
  expect(waterStrength(world.voxelAt(...intake))).toBe(WATER_STRENGTH)
  expect(waterStrength(world.voxelAt(...channel))).toBeGreaterThan(WATER_STRENGTH / 2)
})

test('removing an obstacle reveals the river locally, on a replica and after an old drained save', () => {
  const world = riverWorld(), replica = riverWorld(false)
  const cell = world.terrain.rivers[0].points[0]
  loadRiverCell(world, cell)
  expect(world.set(...cell, Block.Air)).toBe(false)
  world.onBlockChange = ({ cell, block }) => replica.applyRemote(...cell, block)
  expect(world.set(...cell, Block.Stone)).toBe(true)
  loadRiverCell(replica, cell)
  expect(replica.read(...cell)).toBe(Block.Stone)
  const blocked = riverWorld(true, Array.from(world.snapshot()))
  loadRiverCell(blocked, cell)
  expect(blocked.read(...cell)).toBe(Block.Stone)
  expect(world.set(...cell, Block.Air)).toBe(true)
  expect(world.voxelAt(...cell)).toBe(RIVER_WATER)
  expect(replica.voxelAt(...cell)).toBe(RIVER_WATER)
  expect(world.snapshot()).toHaveLength(0)
  const index = cellIndex(...cell)
  const old = riverWorld(true, [packBlockDelta(index, Block.Air), packFlowDelta(index, Block.Air)])
  loadRiverCell(old, cell)
  expect(old.voxelAt(...cell)).toBe(RIVER_WATER)
  expect(old.snapshot()).toHaveLength(0)
})

test.each(['river-bridge', 'summit-bridge'])('the fitted %s has a traversable deck and actual banks on both sides', id => {
  const createTerrain = id === 'summit-bridge' ? alpine : riverIsland
  const terrain = createTerrain()
  const prefab = terrain.prefabs.find(feature => feature.design.id === id)!
  expect(prefab).toBeDefined()
  const { halfLength, rotation } = prefab.fit!
  const { x, y, z } = prefab
  const point = (n: number) => [x + (rotation ? n : 0), z + (rotation ? 0 : n)] as const
  const centerHeight = terrain.surface(x, z)
  expect(centerHeight).toBeLessThan(terrain.waterlineAt(x, z))
  if (id === 'summit-bridge') {
    expect(y - WATERLINE).toBeGreaterThan(60)
    expect(halfLength * 2).toBeGreaterThan(90)
    expect(terrain.waterlineAt(x, z)).toBe(WATERLINE)
  } else expect(terrain.waterlineAt(x, z)).toBeGreaterThan(WATERLINE)
  for (const direction of [-1, 1]) {
    const [px, pz] = point(direction * (halfLength + 1))
    const ground = terrain.surface(px, pz)
    expect(ground).toBeGreaterThan(terrain.waterlineAt(px, pz))
    expect(Math.abs(y - ground)).toBeLessThanOrEqual(2)
  }
  const positions = [-halfLength, -halfLength + 2, 0, halfLength - 2, halfLength].map(point)
  const nearby = createTerrain()
  for (const [px, pz] of [...positions].reverse()) nearby.generate(chunkOf(px), chunkOf(pz))
  for (const [px, pz] of positions) {
    const data = terrain.generate(chunkOf(px), chunkOf(pz))
    const index = columnIndex(localOf(px), y, localOf(pz))
    expect(blocks[data[index]].solid).toBe(true)
    expect(blocks[data[index + AREA]].solid).toBe(false)
    expect(blocks[data[index + 2 * AREA]].solid).toBe(false)
    expect(nearby.generate(chunkOf(px), chunkOf(pz))).toEqual(data)
  }
})
