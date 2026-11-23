import { expect, test, vi } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { Block } from '../src/world/block-ids'
import { AREA, SIZE, cellIndex, chunkOf, columnIndex, localOf, type Vec3 } from '../src/world/grid'
import { meshColumn } from '../src/world/mesher'
import { WATERLINE } from '../src/world/ocean'
import { Terrain } from '../src/world/terrain'
import { packBlockDelta, packFlowDelta } from '../src/world/voxel-delta'
import { RIVER_WATER } from '../src/world/water-level'
import { World } from '../src/world/world'

const alpine = () => new Terrain('alpen:Drei-Gipfel', undefined, 1024, 'archipelago', 'alpen')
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
  return new World('river', 'alpen:Drei-Gipfel', deltas, undefined, authoritative, undefined, 1024, 'archipelago', 'alpen')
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

test('excavating below the river does not drain it into a tunnel', () => {
  const world = riverWorld()
  const cell = world.terrain.rivers[0].points[1]
  const [x, , z] = cell
  loadRiverCell(world, cell)
  const floor = world.terrain.surface(x, z)
  expect(world.set(x, floor, z, Block.Air)).toBe(true)
  for (let tick = 0; tick < 180; tick++) world.water.advance(1 / 60)
  expect(world.voxelAt(...cell)).toBe(RIVER_WATER)
  expect(world.voxelAt(x, floor, z)).toBe(Block.Air)
  expect(Array.from(world.snapshot())).toEqual([packBlockDelta(cellIndex(x, floor, z), Block.Air)])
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
