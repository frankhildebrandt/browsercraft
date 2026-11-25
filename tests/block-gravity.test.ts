import { expect, test } from 'vitest'
import { Block, isDockBlock } from '../src/world/blocks'
import { AREA, HEIGHT, SIZE, chunkOf, columnIndex } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'
import { leafLitter } from '../src/world/tree-seeds'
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

const settledMaterial = (id: number) => leafLitter.get(id)?.seed.leaves ?? id

const fixed: number[] = [Block.Air, Block.Water, Block.Lava, Block.Base, Block.MetroCeilingLight]
const movable = Object.values(Block).filter(id => !fixed.includes(id) && !isDockBlock(id))
const midpoint = Math.ceil(movable.length / 2)
const groups = [movable.slice(0, midpoint), movable.slice(midpoint)].map((materials, index) => [index + 1, materials] as const)

test.each(groups)('movable material group %i settles one block at a time and leaf sprites keep their material', (_, materials) => {
  const world = new World('fall', 'Seed')
  const start = -Math.floor(materials.length / 2)
  for (let cx = chunkOf(start - 1); cx <= chunkOf(start + materials.length); cx++) load(world, cx)
  for (const [x, block] of materials.entries()) expect(world.set(start + x, 8, 8, block)).toBe(true)
  tick(world, 1)
  expect(materials.map((_, x) => settledMaterial(world.read(start + x, 7, 8)))).toEqual(materials)
  tick(world, 12)
  expect(materials.map((_, x) => settledMaterial(world.read(start + x, 1, 8)))).toEqual(materials)
  expect(materials.map((_, x) => world.read(start + x, 2, 8))).toEqual(materials.map(() => Block.Air))
  expect(world.snapshot().every(validPackedDelta)).toBe(true)
})

test('a metro ceiling light stays mounted above an open platform', () => {
  const world = new World('metro-light', 'Seed')
  load(world, 0, cells => {
    cells[columnIndex(8, 6, 8)] = Block.MetroCeilingLight
    cells[columnIndex(8, 7, 8)] = Block.GraniteAshlar
  })
  tick(world, 12)
  expect(world.read(8, 6, 8)).toBe(Block.MetroCeilingLight)
  expect(world.read(8, 5, 8)).toBe(Block.Air)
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
  expect(leafLitter.get(world.read(8, 2, 8))?.seed.leaves).toBe(Block.Leaves)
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
  let fallen = 0
  for (let z = 5; z <= 11; z++) for (let x = 5; x <= 11; x++) for (let y = 1; y <= 3; y++) {
    if (leafLitter.get(world.read(x, y, z))?.seed.leaves === Block.Leaves) fallen++
  }
  expect(fallen).toBe(2)
})

test('a falling tree sheds some canopy blocks outward and saves them at their new positions', () => {
  function collapse() {
    const world = new World('tree', 'Seed')
    load(world, 0)
    for (let y = 1; y <= 5; y++) world.set(8, y, 8, Block.BirchLog)
    for (const [x, z] of [[7, 8], [9, 8], [8, 7], [8, 9]]) {
      for (const y of [3, 4]) world.set(x, y, z, Block.OliveLeaves)
    }
    const slips: Array<{ from: Vec3; to: Vec3 }> = []
    world.onBlockChange = change => {
      if (change.kind === 'gravity' && change.driftFrom) {
        expect(leafLitter.get(change.block)?.seed.leaves).toBe(Block.OliveLeaves)
        slips.push({ from: change.driftFrom, to: change.cell })
      }
    }
    tick(world, 8)
    expect(slips).toHaveLength(0)
    expect(world.read(9, 3, 8)).toBe(Block.OliveLeaves)
    world.set(8, 2, 8, Block.Air)
    tick(world, 10)
    return { world, slips }
  }
  const { world, slips } = collapse()
  expect(slips.length).toBeGreaterThan(0)
  expect(collapse().slips).toEqual(slips)
  for (const { from, to } of slips) {
    expect(to[1]).toBe(from[1] - 1)
    expect(Math.abs(to[0] - from[0]) + Math.abs(to[2] - from[2])).toBe(1)
    expect(Math.abs(to[0] - 8) + Math.abs(to[2] - 8)).toBeGreaterThan(Math.abs(from[0] - 8) + Math.abs(from[2] - 8))
  }
  const restored = new World('tree', 'Seed', world.snapshot())
  load(restored, 0)
  let leaves = 0
  for (let z = 5; z <= 11; z++) for (let x = 5; x <= 11; x++) for (let y = 1; y <= 5; y++) {
    expect(restored.read(x, y, z)).toBe(world.read(x, y, z))
    if (settledMaterial(world.read(x, y, z)) === Block.OliveLeaves) leaves++
  }
  expect(leaves).toBe(8)
})

test('a leaf can drift only through loaded, vacant, dry cells and other building materials still fall straight', () => {
  const world = new World('drift', 'Seed')
  load(world, 0)
  const from: Vec3 = [15, 4, 8], to: Vec3 = [16, 3, 8]
  world.set(...from, Block.OliveLeaves)
  expect(world.dropBlock(from, to)).toBe(false)
  load(world, 1)
  world.set(...from, Block.Boards)
  expect(world.dropBlock(from, to)).toBe(false)
  world.set(...from, Block.OliveLeaves)
  world.set(16, 4, 8, Block.Stone)
  expect(world.dropBlock(from, to)).toBe(false)
  world.set(16, 4, 8, Block.Air)
  world.writeFlow(...to, flowingWater(23))
  expect(world.dropBlock(from, to)).toBe(false)
  expect(waterStrength(world.voxelAt(...to))).toBe(23)
  world.writeFlow(...to, Block.Air)
  expect(world.dropBlock(from, to)).toBe(true)
  expect(world.read(...from)).toBe(Block.Air)
  expect(leafLitter.get(world.read(...to))?.seed.leaves).toBe(Block.OliveLeaves)
})
