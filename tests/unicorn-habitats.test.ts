import { expect, test } from 'vitest'
import { Block } from '../src/world/block-ids'
import { AREA, SIZE, chunkOf, columnIndex, type Vec3 } from '../src/world/grid'
import { UnicornHabitats } from '../src/world/unicorn-habitats'
import { flowingWater } from '../src/world/water-level'
import { World } from '../src/world/world'

const examples = [
  ['alpen', 'alpine', -36, -21],
  ['steppe', 'steppe', 2, -5],
  ['temperate', 'grassland', 28, 20],
  ['birkenhain', 'woodland', -13, 24],
] as const

test.each(examples)('%s has a traversable %s pasture on a generated island', (biome, variant, x, z) => {
  const world = new World(biome, biome + ':Einhornweide~wild', [], undefined, false, undefined, 256, 'oval', biome)
  const wildlife = new UnicornHabitats(world)
  expect(wildlife.nearby(x, z, 32)).toEqual([])
  expect(world.columns.size).toBe(0)
  const cx = chunkOf(x), cz = chunkOf(z)
  const generated = world.terrain.generateColumn(cx, cz)
  world.acceptData(cx, cz, world.request(cx, cz).revision, generated.data, generated.oceanFloor, generated.sections)
  const found = wildlife.nearby(x, z, 16)
  expect(found).toHaveLength(1)
  const { from, to } = found[0]
  expect(found[0].variant).toBe(variant)
  expect(to[1]).toBe(from[1])
  const length = Math.hypot(to[0] - from[0], to[2] - from[2])
  expect(length).toBeGreaterThanOrEqual(2)
  for (let step = 0; step <= length; step++) {
    const tx = Math.floor(from[0] + (to[0] - from[0]) * step / length)
    const tz = Math.floor(from[2] + (to[2] - from[2]) * step / length)
    expect(world.precipitationCeiling(tx, tz)).toBe(from[1])
  }
  expect(new UnicornHabitats(world).nearby(x, z, 16)).toEqual(found)
  expect(wildlife.nearby(x + 150, z, 16)).toEqual([])
  world.remove(cx, cz)
  expect(wildlife.nearby(x, z, 16)).toEqual([])
})

function flatChunk(world: World, cx: number, cz: number, ground: number) {
  const data = new Uint16Array(AREA * 48)
  for (let z = 0; z < SIZE; z++) for (let x = 0; x < SIZE; x++) data[columnIndex(x, 36, z)] = ground
  world.acceptData(cx, cz, world.request(cx, cz).revision, data, null, new Map())
}

test.each([
  ['winterlande', 'snow', -37, 33, -42, Block.Ice],
  ['tafelkrone', 'summit', 26, 122, -27, Block.Sandstone],
] as const)('%s places its specialist on actual snow or high summit ground', (biome, variant, x, height, z, unsuitable) => {
  const create = () => new World('wild', biome + ':Einhornweide~wild', [], undefined, false, undefined, 256, 'oval', biome)
  const world = create(), lowland = create()
  const west = 2 * Math.floor(chunkOf(x) / 2), north = 2 * Math.floor(chunkOf(z) / 2)
  for (let cx = west; cx < west + 2; cx++) for (let cz = north; cz < north + 2; cz++) {
    const column = world.terrain.generateColumn(cx, cz)
    world.acceptData(cx, cz, world.request(cx, cz).revision, column.data, column.oceanFloor, column.sections)
    flatChunk(lowland, cx, cz, unsuitable)
  }
  const [pasture] = new UnicornHabitats(world).nearby(x, z, 5)
  expect(pasture.variant).toBe(variant)
  expect(pasture.from).toEqual([x + .5, height, z + .5])
  if (variant === 'snow') expect(world.voxelAt(x, height - 1, z)).toBe(Block.Snow)
  else {
    const [[sx, sz]] = world.terrain.summitHints
    expect(Math.hypot(sx - x, sz - z)).toBeLessThan(20)
    expect(Math.abs(world.terrain.surface(Math.round(sx), Math.round(sz)) + 1 - height)).toBeLessThan(4)
  }
  expect(new UnicornHabitats(lowland).nearby(x, z, 40)).toEqual([])
})

test('a unicorn can move across an open meadow and its whole roaming area respects new obstacles', () => {
  const world = new World('field', 'temperate:Einhornweide~wild', [], undefined, false, undefined, 256, 'oval')
  flatChunk(world, 1, 1, Block.Meadow)
  const wildlife = new UnicornHabitats(world)
  const bounds = () => wildlife.nearby(24, 24, 16)[0].bounds!
  const open = bounds()
  expect(open.maxX - open.minX).toBeGreaterThan(9)
  expect(open.maxZ - open.minZ).toBeGreaterThan(9)
  world.set(25, 36, 27, Block.Air)
  world.set(18, 39, 21, Block.Stone)
  world.applyFlow(22, 37, 28, flowingWater(16))
  const reachable = bounds()
  expect(reachable).not.toEqual(open)
  for (let x = reachable.minX; x <= reachable.maxX; x++) for (let z = reachable.minZ; z <= reachable.maxZ; z++) {
    const px = Math.floor(x), pz = Math.floor(z)
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
      if (Math.abs(dx) <= 1 && Math.abs(dz) <= 1) expect(world.voxelAt(px + dx, 36, pz + dz)).toBe(Block.Meadow)
      for (let y = 37; y <= 39; y++) expect(world.voxelAt(px + dx, y, pz + dz)).toBe(Block.Air)
    }
  }
})

test('changes to the floor, headroom and flowing water invalidate a known route', () => {
  const world = new World('field', 'temperate:Einhornweide~wild', [], undefined, false, undefined, 256, 'oval')
  flatChunk(world, 1, 1, Block.Meadow)
  const wildlife = new UnicornHabitats(world)
  const nearby = () => wildlife.nearby(24, 24, 16)
  const initial = nearby()
  expect(initial).toHaveLength(1)
  const [x, y, z] = initial[0].from.map(Math.floor) as Vec3
  for (const [height, obstruction, original] of [[y - 1, Block.Air, Block.Meadow], [y + 2, Block.Stone, Block.Air]]) {
    expect(world.set(x, height, z, obstruction)).toBe(true)
    expect(nearby()).not.toEqual(initial)
    expect(world.set(x, height, z, original)).toBe(true)
    expect(nearby()).toEqual(initial)
  }
  world.applyFlow(x, y, z, flowingWater(16))
  expect(nearby()).not.toEqual(initial)
  world.applyFlow(x, y, z, Block.Air)
  expect(nearby()).toEqual(initial)
})

test('the first suitable chunk of a pasture is independent of the order in which chunks arrive', () => {
  const create = () => new World('field', 'temperate:Einhornweide~wild', [], undefined, false, undefined, 256, 'oval')
  const first = create(), second = create()
  const a = new UnicornHabitats(first), b = new UnicornHabitats(second)
  flatChunk(first, 1, 1, Block.Water)
  flatChunk(first, 0, 1, Block.Meadow)
  flatChunk(second, 0, 1, Block.Meadow)
  const pastures = a.nearby(16, 16, 24)
  expect(pastures.map(v => v.id)).toEqual(['0,1'])
  expect(b.nearby(16, 16, 24)).toEqual([])
  flatChunk(second, 1, 1, Block.Water)
  expect(b.nearby(16, 16, 24)).toEqual(pastures)
})

test('the room resolves a nearby fallback by loading only its missing higher-priority column', () => {
  const world = new World('field', 'temperate:Einhornweide~wild', [], undefined, false, undefined, 256, 'oval')
  flatChunk(world, 0, 1, Block.Meadow)
  const wildlife = new UnicornHabitats(world)
  const requested: number[][] = []
  const load = { radius: 5, column(x: number, z: number) {
    requested.push([x, z])
    flatChunk(world, chunkOf(x), chunkOf(z), Block.Water)
  } }
  // The chosen meadow is already streamed to the client, while the room is missing the first candidate in its field.
  expect(wildlife.nearby(8, 24, 32)).toEqual([])
  const found = wildlife.nearby(8, 24, 32, load)
  expect(found.map(p => p.id)).toEqual(['0,1'])
  expect(requested).toEqual([[16, 16]])
  expect(wildlife.nearby(8, 24, 32, load)).toEqual(found)
  expect(requested).toHaveLength(1)
  // A wider search for returning animals does not generate distant fields, and a busy field boundary costs one load per tick.
  wildlife.nearby(32, 32, 64, { ...load, radius: 1 })
  expect(requested).toHaveLength(1)
  wildlife.nearby(32, 32, 64, { ...load, radius: 14 })
  expect(requested).toHaveLength(2)
})
