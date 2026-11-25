import { IDBFactory } from 'fake-indexeddb'
import { expect, test } from 'vitest'
import { Fires } from '../src/game/fire'
import { Session, startPose } from '../src/game/session'
import { makeRecord } from '../src/save/save-record'
import { SaveService } from '../src/save/save-service'
import { Block } from '../src/world/blocks'
import { ALPINE_HORNS_GENERATOR_VERSION, GENERATOR_VERSION, HEIGHT, MAX, MIN, MIN_Y, SIZE, SURFACE_HEIGHT,
  cellIndex, chunkOf, columnIndex, localOf } from '../src/world/grid'
import { meshColumn } from '../src/world/mesher'
import { Terrain } from '../src/world/terrain'
import { packBlockDelta, packFlowDelta, unpackDelta, validPackedDelta } from '../src/world/voxel-delta'
import { FALLING_WATER, flowingWater } from '../src/world/water-level'
import { World } from '../src/world/world'

function load(world: World, x: number, z: number) {
  const cx = chunkOf(x), cz = chunkOf(z)
  world.acceptData(cx, cz, world.request(cx, cz).revision, world.terrain.generate(cx, cz))
}

test('legacy delta bytes remain stable and high blocks and water keep distinct encodings', () => {
  const legacy = cellIndex(12, 95, -14)
  expect(packBlockDelta(legacy, Block.Air)).toBe(legacy * 16)
  expect(packBlockDelta(legacy, Block.Granite)).toBe(0x40000000 + legacy * 128 + Block.Granite)
  expect(packFlowDelta(legacy, FALLING_WATER)).toBe(0x80000000 + legacy * 256 + FALLING_WATER)

  for (const y of [MIN_Y + 1, -1, 0, 95, 96, 127, 128, SURFACE_HEIGHT, HEIGHT - 1]) {
    for (const [x, z] of [[MIN, MIN], [MAX, MAX]]) {
      const index = cellIndex(x, y, z)
      for (const id of [Block.Air, Block.Granite, Block.Water, Block.Torch]) {
        const packed = packBlockDelta(index, id)
        expect(validPackedDelta(packed)).toBe(true)
        expect(unpackDelta(packed)).toMatchObject({ index, id })
        expect(unpackDelta(packed).kind).not.toBe('flow')
      }
      for (const id of [Block.Air, flowingWater(4), FALLING_WATER]) {
        const packed = packFlowDelta(index, id)
        expect(validPackedDelta(packed)).toBe(true)
        expect(unpackDelta(packed)).toEqual({ index, id, kind: 'flow' })
      }
    }
  }
  expect(validPackedDelta(packBlockDelta(cellIndex(0, MIN_Y, 0), Block.Air))).toBe(false)
})

test('deep excavations, high blocks and signed coordinates use sparse sections and survive unloading', () => {
  const world = new World('depths', 'alpen:Lotsenholm')
  load(world, 15, 3)
  load(world, 16, 3)
  expect(world.read(15, MIN_Y, 3)).toBe(Block.Base)
  expect(world.read(15, MIN_Y + 1, 3)).toBe(Block.Stone)
  const initial = world.meshData(0, 0)!
  const originalSections = [...initial.sections.keys()]
  const editedDepths = [chunkOf(MIN_Y + 1), chunkOf(HEIGHT - 1)]
  expect(originalSections.some(section => editedDepths.includes(section))).toBe(false)
  expect(initial.data.length).toBeLessThan(HEIGHT * 128)
  expect(world.set(15, MIN_Y, 3, Block.Air)).toBe(false)
  expect(world.set(15, MIN_Y + 1, 3, Block.Air)).toBe(true)
  expect(world.set(15, MIN_Y + 2, 3, Block.Torch)).toBe(true)
  expect(world.set(15, 0, 3, Block.Air)).toBe(true)
  expect(world.set(15, HEIGHT - 1, 3, Block.Granite)).toBe(true)
  expect(world.writeFlow(15, MIN_Y + 1, 3, flowingWater(4))).toBe(true)
  expect(world.torchesNear([15, MIN_Y + 3, 3], 5)).toEqual([[15, MIN_Y + 2, 3]])
  const edited = world.meshData(0, 0)!
  expect(new Set(edited.sections.keys())).toEqual(new Set([...originalSections, ...editedDepths]))
  const neighbor = meshColumn(world.meshData(1, 0)!, [edited], 1, 0)
  expect(neighbor.some(section => section.y === chunkOf(MIN_Y) * SIZE && section.land)).toBe(true)
  const saved = world.snapshot()
  expect(saved).toBeInstanceOf(Float64Array)
  expect(saved.every(validPackedDelta)).toBe(true)
  const restored = new World('restored', world.seed, saved)
  load(restored, 15, 3)
  expect(restored.read(15, 0, 3)).toBe(Block.Air)
  expect(restored.baseAt(15, MIN_Y + 1, 3)).toBe(Block.Air)
  expect(restored.voxelAt(15, MIN_Y + 1, 3)).toBe(flowingWater(4))
  expect(restored.read(15, HEIGHT - 1, 3)).toBe(Block.Granite)
})

test('an existing island saves blocks, water and player position up to the raised ceiling', async () => {
  const store = new SaveService(new IDBFactory())
  const world = new World('existing', 'alpen:Lotsenholm', undefined, GENERATOR_VERSION)
  const original = new Session(world.id, 'Hoher Bau', world.seed, 'free', undefined, { world, fire: new Fires(world) })
  const y = HEIGHT - 1
  load(world, 0, 0)
  expect(world.set(1, y, 1, Block.Granite)).toBe(true)
  expect(world.set(2, y, 1, Block.Water)).toBe(true)
  expect(world.writeFlow(2, y, 1, Block.Air)).toBe(true)
  expect(world.writeFlow(3, y, 1, FALLING_WATER)).toBe(true)
  expect(world.set(1, HEIGHT, 1, Block.Granite)).toBe(false)
  expect(world.read(1, HEIGHT, 1)).toBe(Block.Base)

  const top = meshColumn(world.meshData(0, 0)!, []).at(-1)
  expect(top?.y).toBe(HEIGHT - SIZE)
  expect(top?.land).toBeDefined()
  expect(top?.water).toBeDefined()
  original.player.pose.position = [4.5, HEIGHT - 3, 2.5]
  await store.put(makeRecord(original.snapshot(), 1), 0)
  const saved = await store.load(original.id)
  expect(saved.generator).toBe(GENERATOR_VERSION)
  const restored = new Session(saved.id, saved.name, saved.seed, saved.mode, saved)
  load(restored.world, 0, 0)
  expect(restored.player.pose).toEqual(original.player.pose)
  expect(restored.world.read(1, y, 1)).toBe(Block.Granite)
  expect(restored.world.baseAt(2, y, 1)).toBe(Block.Water)
  expect(restored.world.voxelAt(2, y, 1)).toBe(Block.Air)
  expect(restored.world.voxelAt(3, y, 1)).toBe(FALLING_WATER)
})

test.each(['Lotsenholm', 'Hochgrat', 'Abendfelsen'])('generator 31 rebuilds the original high alpine peaks in %s', name => {
  const seed = 'alpen:' + name
  const terrain = new Terrain(seed, ALPINE_HORNS_GENERATOR_VERSION)
  let peak = { x: 0, z: 0, y: 0 }
  for (let z = -terrain.width / 2; z < terrain.width / 2; z += 4) {
    for (let x = -terrain.width / 2; x < terrain.width / 2; x += 4) {
      const y = terrain.surface(x, z)
      if (y > peak.y) peak = { x, z, y }
    }
  }
  expect(peak.y).toBeGreaterThan(SURFACE_HEIGHT)
  expect(HEIGHT - 1 - peak.y).toBeGreaterThanOrEqual(63)
  const data = terrain.generate(chunkOf(peak.x), chunkOf(peak.z))
  expect([Block.Snow, Block.SnowyGranite]).toContain(data[columnIndex(localOf(peak.x), peak.y, localOf(peak.z))])
  expect(startPose(new World('alps', seed, [], ALPINE_HORNS_GENERATOR_VERSION)).pitch).toBeGreaterThan(0)
})
