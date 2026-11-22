import { expect, test } from 'vitest'
import { Block } from '../src/world/blocks'
import { AREA, HEIGHT, MAX, SIZE, chunkOf, columnIndex, localOf } from '../src/world/grid'
import { WATERLINE } from '../src/world/ocean'
import { World, validPackedDelta } from '../src/world/world'
import { FALLING_WATER, WATER_STRENGTH, flowingWater, waterStrength } from '../src/world/water-level'

function loadTank(world: World, cx: number) {
  const data = new Uint16Array(AREA * HEIGHT)
  for (let z = 0; z < SIZE; z++) {
    for (let x = 0; x < SIZE; x++) {
      const wx = cx * SIZE + x
      data[columnIndex(x, 4, z)] = Block.Stone
      if (z !== 8 || wx < -1 || wx > 1) {
        for (let y = 5; y <= 8; y++) data[columnIndex(x, y, z)] = Block.Stone
      }
    }
  }
  const { revision } = world.request(cx, 0)
  world.acceptData(cx, 0, revision, data)
}

function simulate(world: World, ticks = 25) {
  for (let tick = 0; tick < ticks; tick++) world.water.advance(.1)
}

test('a placed quantity stays finite as it falls and eventually crosses a chunk seam', () => {
  const world = new World('runoff', 'seed')
  loadTank(world, -1)
  world.set(-1, 8, 8, Block.Water)
  world.water.advance(.1)
  expect(world.voxelAt(-1, 7, 8)).toBe(FALLING_WATER)
  expect(world.voxelAt(-1, 8, 8)).toBe(Block.Air)
  expect(world.read(-1, 6, 8)).toBe(Block.Air)
  simulate(world)
  loadTank(world, 0)
  simulate(world, 80)
  const depths = [-1, 0, 1].map(x => waterStrength(world.voxelAt(x, 5, 8)))
  expect(depths.reduce((total, volume) => total + volume, 0)).toBe(WATER_STRENGTH)
  expect(Math.max(...depths) - Math.min(...depths)).toBeLessThanOrEqual(2)

  const restored = new World('runoff', 'seed', world.snapshot())
  loadTank(restored, 0)
  loadTank(restored, -1)
  expect(restored.voxelAt(-1, 8, 8)).toBe(Block.Air)
  expect([-1, 0, 1].map(x => waterStrength(restored.voxelAt(x, 5, 8)))).toEqual(depths)
})

test('opening a dam evens out a finite pool without losing water, including after unloading and restoring', () => {
  const world = new World('dam', 'seed')
  loadTank(world, -1)
  loadTank(world, 0)
  world.set(0, 5, 8, Block.Stone)
  world.writeFlow(-1, 5, 8, flowingWater(WATER_STRENGTH))
  world.water.wake(-1, 5, 8)
  simulate(world)
  expect(world.read(1, 5, 8)).toBe(Block.Air)

  world.set(0, 5, 8, Block.Air)
  simulate(world)
  const depths = [-1, 0, 1].map(x => waterStrength(world.voxelAt(x, 5, 8)))
  expect(depths.reduce((total, depth) => total + depth, 0)).toBe(WATER_STRENGTH)
  expect(Math.max(...depths) - Math.min(...depths)).toBeLessThanOrEqual(2)
  expect(world.submerged(1.5, 5.2, 8.5)).toBe(true)
  expect(world.submerged(1.5, 5.7, 8.5)).toBe(false)

  world.remove(0, 0)
  expect(world.snapshot().every(validPackedDelta)).toBe(true)
  const loaded = new World('dam', 'seed', world.snapshot())
  loadTank(loaded, 0)
  loadTank(loaded, -1)
  expect([-1, 0, 1].map(x => waterStrength(loaded.voxelAt(x, 5, 8)))).toEqual(depths)
})

test.each([32, WATER_STRENGTH])('water rises into a connected basin and conserves %i surface units', volume => {
  const world = new World('connected', 'seed')
  loadTank(world, -1)
  loadTank(world, 0)
  for (let y = 6; y <= 8; y++) world.set(0, y, 8, Block.Stone)
  for (const x of [-1, 0, 1]) world.writeFlow(x, 5, 8, flowingWater(WATER_STRENGTH))
  if (volume === WATER_STRENGTH) world.set(-1, 6, 8, Block.Water)
  else world.writeFlow(-1, 6, 8, flowingWater(volume))
  world.water.wake(-1, 6, 8)
  simulate(world)
  expect(waterStrength(world.voxelAt(-1, 6, 8))).toBe(volume / 2)
  expect(waterStrength(world.voxelAt(1, 6, 8))).toBe(volume / 2)
  expect(waterStrength(world.voxelAt(0, 5, 8))).toBe(WATER_STRENGTH)
})

test('a natural water cell empties through a new gap and does not regenerate after reload', () => {
  function load(world: World) {
    const data = new Uint16Array(AREA * HEIGHT).fill(Block.Stone)
    data[columnIndex(8, 8, 8)] = Block.Water
    world.acceptData(0, 0, world.request(0, 0).revision, data)
  }
  const world = new World('natural', 'seed')
  load(world)
  world.set(8, 7, 8, Block.Air)
  simulate(world)
  expect(world.voxelAt(8, 8, 8)).toBe(Block.Air)
  expect(waterStrength(world.voxelAt(8, 7, 8))).toBe(WATER_STRENGTH)
  const restored = new World('natural', 'seed', world.snapshot())
  load(restored)
  expect(restored.voxelAt(8, 8, 8)).toBe(Block.Air)
  expect(waterStrength(restored.voxelAt(8, 7, 8))).toBe(WATER_STRENGTH)
})

test('the decorative ocean exterior does not refill the editable world', () => {
  const world = new World('boundary', 'seed')
  const cx = chunkOf(MAX)
  const data = new Uint16Array(AREA * HEIGHT).fill(Block.Stone)
  data[columnIndex(localOf(MAX), WATERLINE, 8)] = Block.Water
  world.acceptData(cx, 0, world.request(cx, 0).revision, data)
  world.set(MAX, WATERLINE - 1, 8, Block.Air)
  simulate(world)
  expect(world.voxelAt(MAX, WATERLINE, 8)).toBe(Block.Air)
  expect(waterStrength(world.voxelAt(MAX, WATERLINE - 1, 8))).toBe(WATER_STRENGTH)
})

test('building into water displaces the same volume and fails when it is trapped', () => {
  const world = new World('block', 'seed')
  const data = new Uint16Array(AREA * HEIGHT).fill(Block.Stone)
  data[columnIndex(8, 8, 8)] = Block.Water
  world.acceptData(0, 0, world.request(0, 0).revision, data)
  expect(world.set(8, 8, 8, Block.Boards)).toBe(false)
  expect(world.read(8, 8, 8)).toBe(Block.Water)
  world.set(8, 9, 8, Block.Air)
  expect(world.set(8, 8, 8, Block.Boards)).toBe(true)
  expect(world.read(8, 8, 8)).toBe(Block.Boards)
  expect(waterStrength(world.voxelAt(8, 9, 8))).toBe(WATER_STRENGTH)
})
