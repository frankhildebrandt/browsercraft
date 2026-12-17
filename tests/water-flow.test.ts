import { expect, test } from 'vitest'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { Block } from '../src/world/blocks'
import { AREA, HEIGHT, MAX, SIZE, cellCoordinates, cellIndex, chunkOf, columnIndex, localOf } from '../src/world/grid'
import { meshColumn } from '../src/world/mesher'
import { WATERLINE } from '../src/world/ocean'
import { World, validPackedDelta } from '../src/world/world'
import { FALLING_WATER, WATER_STRENGTH, flowingWater, waterStrength } from '../src/world/water-level'
import { LiquidPressure } from 'slop3.js/voxel/pressure'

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

function simulate(world: World, tenths = 25) {
  const frames = Math.round(tenths / 10 / SIMULATION_STEP)
  for (let frame = 0; frame < frames; frame++) world.water.advance(SIMULATION_STEP)
}

test('a placed quantity stays finite as it falls and eventually crosses a chunk seam', () => {
  const world = new World('runoff', 'seed')
  loadTank(world, -1)
  world.set(-1, 8, 8, Block.Water)
  for (let frame = 0; frame < 3; frame++) expect(world.water.advance(SIMULATION_STEP)).toBe(false)
  expect(world.water.advance(SIMULATION_STEP)).toBe(true)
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

test('a deep reservoir fills the basin across a low opening and resumes after reload', () => {
  const top = 20, channelZ = 8
  const load = (world: World, cx: number) => {
    const data = new Uint16Array(AREA * SIZE * 2).fill(Block.Stone)
    for (let y = 1; y <= top + 1; y++) {
      if (cx < 0) {
        const block = y <= top ? Block.Water : Block.Air
        for (let z = 1; z <= 14; z++) for (let x = 1; x < SIZE; x++) data[columnIndex(x, y, z)] = block
      } else {
        for (const x of [1, 2]) data[columnIndex(x, y, channelZ)] = Block.Air
      }
    }
    world.acceptData(cx, 0, world.request(cx, 0).revision, data)
  }
  const volume = (world: World) => {
    let total = 0
    for (let y = 1; y <= top + 1; y++) for (let z = 0; z < SIZE; z++) {
      for (let x = -SIZE; x < SIZE; x++) total += waterStrength(world.voxelAt(x, y, z))
    }
    return total
  }
  const world = new World('deep-reservoir', 'Kiesel')
  load(world, -1)
  load(world, 0)
  world.water.wake(-1, 1, channelZ)
  simulate(world)
  expect(world.read(1, 1, channelZ)).toBe(Block.Air)

  const initial = volume(world)
  expect(world.set(0, 1, channelZ, Block.Air)).toBe(true)
  simulate(world, 80)
  expect(waterStrength(world.voxelAt(2, 3, channelZ))).toBe(WATER_STRENGTH)
  expect(world.read(2, top, channelZ)).toBe(Block.Air)
  expect(volume(world)).toBe(initial)

  const restored = new World(world.id, world.seed, world.snapshot())
  load(restored, 0)
  load(restored, -1)
  simulate(restored, 420)
  expect(volume(restored)).toBe(initial)
  const surfaces = [-1, 1, 2].map(x => waterStrength(restored.voxelAt(x, top, channelZ)))
  expect(Math.min(...surfaces)).toBeGreaterThan(WATER_STRENGTH / 2)
  expect(Math.max(...surfaces) - Math.min(...surfaces)).toBeLessThanOrEqual(2)

  const surface = meshColumn(restored.meshData(0, 0)!, [restored.meshData(-1, 0)]).find(({ y }) => y === SIZE)?.water!
  const renderedHeights: number[] = []
  for (let i = 0; i < surface.positions.length; i += 3) {
    if (surface.normals[i + 1] === 1 && surface.positions[i] >= 2) renderedHeights.push(SIZE + surface.positions[i + 1])
  }
  expect(renderedHeights.length).toBeGreaterThan(0)
  const expected = top + surfaces[2] / WATER_STRENGTH
  expect(renderedHeights.every(y => Math.abs(y - expected) <= 2 / WATER_STRENGTH)).toBe(true)
})

test('wider and taller openings pass more water at the same starting pressure', () => {
  const measure = (width: number, height: number) => {
    const world = new World('aperture', 'Kiesel')
    for (const cx of [-1, 0]) {
      const data = new Uint16Array(AREA * SIZE).fill(Block.Stone)
      const first = cx < 0 ? 8 : 1
      const waterline = cx < 0 ? 13 : 3
      for (let y = 1; y < SIZE; y++) for (let z = 4; z <= 11; z++) {
        for (let x = first; x < first + 8; x++) data[columnIndex(x, y, z)] = y <= waterline ? Block.Water : Block.Air
      }
      world.acceptData(cx, 0, world.request(cx, 0).revision, data)
    }
    const volume = (first: number, last: number) => {
      let total = 0
      for (let y = 1; y < SIZE; y++) for (let z = 4; z <= 11; z++) {
        for (let x = first; x <= last; x++) total += waterStrength(world.voxelAt(x, y, z))
      }
      return total
    }
    const initial = volume(-8, 8)
    const receiving = volume(1, 8)
    for (let y = 1; y <= height; y++) for (let z = 5; z < 5 + width; z++) world.set(0, y, z, Block.Air)
    simulate(world, 50)
    expect(volume(-8, 8)).toBe(initial)
    return volume(1, 8) - receiving
  }

  const small = measure(1, 1)
  const wider = measure(6, 1)
  const wideAndTall = measure(6, 6)
  expect(small).toBeGreaterThan(0)
  expect(wider).toBeGreaterThan(small)
  expect(wideAndTall).toBeGreaterThan(small * 2)
  expect(wideAndTall).toBeGreaterThan(wider)
})

test('a pressure pulse draws from the connected top layer without opening a one-cell crater', () => {
  const reservoir = new Map<number, number>()
  const edits = new Map<number, number>()
  for (let x = -3; x < 0; x++) {
    for (let y = 4; y <= 7; y++) reservoir.set(cellIndex(x, y, 8), WATER_STRENGTH)
    reservoir.set(cellIndex(x, 8, 8), 0)
  }
  reservoir.set(cellIndex(0, 4, 8), WATER_STRENGTH)
  reservoir.set(cellIndex(1, 4, 8), 8)
  const level = (x: number, y: number, z: number) => {
    const key = cellIndex(x, y, z)
    return edits.get(key) ?? reservoir.get(key) ?? -1
  }
  const solver = new LiquidPressure({ index: cellIndex, coordinates: cellCoordinates }, WATER_STRENGTH, level)
  solver.equalize([cellIndex(-1, 4, 8)], edits)
  const remaining = [-3, -2, -1].map(x => level(x, 7, 8))
  expect(Math.min(...remaining)).toBeGreaterThan(WATER_STRENGTH / 2)
  expect(level(1, 4, 8)).toBe(WATER_STRENGTH)
  expect(remaining.reduce((sum, amount) => sum + amount, 0) + level(1, 4, 8)).toBe(3 * WATER_STRENGTH + 8)
})

test.each([{ blocked: false }, { blocked: true }])('pressure respects a wall in a long downhill tunnel ($blocked)', ({ blocked }) => {
  const world = new World('alpine-outlet', 'Kiesel')
  const floor = 399, top = floor + 12
  for (const cx of [-1, 0, 1]) {
    const data = new Uint16Array(AREA * (top + 2)).fill(Block.Stone)
    for (let lx = 0; lx < SIZE; lx++) for (let z = 6; z < 10; z++) {
      const x = cx * SIZE + lx
      for (let y = floor - 4; y <= top + 1; y++) {
        let id: number = Block.Stone
        if (x >= -12 && x <= -2 && y >= floor) id = y <= top ? Block.Water : Block.Air
        if (x >= 0 && x < 18 && y >= floor && y <= floor + 2 && !(blocked && x === 8)) id = Block.Air
        if (x >= 18 && x <= 26) id = Block.Air
        data[columnIndex(lx, y, z)] = id
      }
    }
    world.acceptData(cx, 0, world.request(cx, 0).revision, data)
  }
  const volume = (minX: number, maxX: number, minY: number, maxY: number) => {
    let total = 0
    for (let x = minX; x <= maxX; x++) for (let z = 6; z < 10; z++) {
      for (let y = minY; y <= maxY; y++) total += waterStrength(world.voxelAt(x, y, z))
    }
    return total / WATER_STRENGTH
  }
  const initial = volume(-12, 26, floor - 4, top + 1)
  for (let z = 6; z < 10; z++) for (let y = floor; y <= floor + 2; y++) world.set(-1, y, z, Block.Air)
  simulate(world, 30)
  const upperTunnel = volume(9, 17, floor + 1, floor + 2)
  const outlet = volume(18, 26, floor - 4, top + 1)
  if (blocked) {
    expect(upperTunnel).toBe(0)
    expect(outlet).toBe(0)
  } else {
    expect(upperTunnel).toBeGreaterThan(20)
    expect(outlet).toBeGreaterThan(55)
  }
  expect(volume(-12, 26, floor - 4, top + 1)).toBe(initial)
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
