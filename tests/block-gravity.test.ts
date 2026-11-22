import { expect, test } from 'vitest'
import { Block } from '../src/world/blocks'
import { AREA, HEIGHT, SIZE, columnIndex } from '../src/world/grid'
import { WATER_STRENGTH, flowingWater, waterStrength } from '../src/world/water-level'
import { World, validPackedDelta } from '../src/world/world'

function load(world: World, cx: number, place?: (data: Uint16Array) => void) {
  const data = new Uint16Array(AREA * HEIGHT)
  data.fill(Block.Base, 0, AREA)
  place?.(data)
  world.acceptData(cx, 0, world.request(cx, 0).revision, data)
}

function tick(world: World, count: number) {
  for (let t = 0; t < count; t++) world.gravity.advance(.1)
}

test('every movable material settles one block at a time without changing material', () => {
  const world = new World('fall', 'Seed')
  load(world, 0)
  const materials = Object.values(Block).filter(id => id !== Block.Air && id !== Block.Water && id !== Block.Base)
  for (const [x, block] of materials.entries()) world.set(x + 1, 8, 8, block)
  tick(world, 1)
  expect(materials.map((_, x) => world.read(x + 1, 7, 8))).toEqual(materials)
  tick(world, 12)
  expect(materials.map((_, x) => world.read(x + 1, 1, 8))).toEqual(materials)
  expect(materials.map((_, x) => world.read(x + 1, 2, 8))).toEqual(materials.map(() => Block.Air))
  expect(world.snapshot().every(validPackedDelta)).toBe(true)
})

test('a bridge across a seam holds until its last support is removed', () => {
  const world = new World('seam', 'Seed')
  load(world, -1)
  world.set(-1, 3, 8, Block.Boards)
  tick(world, 4)
  expect(world.read(-1, 3, 8)).toBe(Block.Boards)
  load(world, 0)
  world.set(0, 1, 8, Block.Stone)
  world.set(0, 2, 8, Block.Stone)
  world.set(0, 3, 8, Block.Log)
  tick(world, 4)
  expect(world.read(-1, 3, 8)).toBe(Block.Boards)
  world.set(0, 2, 8, Block.Air)
  tick(world, 1)
  expect(world.read(-1, 2, 8)).toBe(Block.Boards)
  expect(world.read(0, 2, 8)).toBe(Block.Log)
})

test('loaded unsupported terrain falls and displaces the water underneath it', () => {
  const world = new World('displace', 'Seed')
  load(world, 0, data => { data[columnIndex(SIZE / 2, 3, 8)] = Block.Leaves })
  world.writeFlow(8, 2, 8, flowingWater(WATER_STRENGTH / 2))
  expect(world.gravity.advance(.1, () => true)).toBe(false)
  expect(world.gravity.advance(.1)).toBe(true)
  expect(world.read(8, 2, 8)).toBe(Block.Leaves)
  expect(waterStrength(world.voxelAt(8, 3, 8))).toBe(WATER_STRENGTH / 2)
})

test('a hanging block can be braced by a connected layer above it', () => {
  const world = new World('canopy', 'Seed')
  load(world, 0)
  for (let y = 1; y <= 4; y++) world.set(8, y, 8, Block.Log)
  world.set(9, 4, 8, Block.Leaves)
  world.set(9, 3, 8, Block.Leaves)
  tick(world, 6)
  expect(world.read(9, 3, 8)).toBe(Block.Leaves)
  world.set(8, 2, 8, Block.Air)
  tick(world, 12)
  expect(world.read(9, 4, 8)).toBe(Block.Air)
  expect(world.read(9, 2, 8)).toBe(Block.Leaves)
})
