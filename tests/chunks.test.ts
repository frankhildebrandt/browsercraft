import { expect, test } from 'vitest'
import { applyReply } from '../src/world/jobs'
import { World } from '../src/world/world'
import { Block } from '../src/world/blocks'
const SEED = 'Morgenbucht'

test('stale meshes cannot overwrite edits or reappear after a column reload', () => {
  const world = new World('west', SEED)
  const column = world.request(-1, 0)
  world.acceptData(-1, 0, column.revision, world.terrain.generate(-1, 0))
  const reply = { kind: 'mesh', world: world.id, x: -1, z: 0, revision: column.revision, sections: [] } as const
  expect(applyReply(world, reply)).toBe(true)
  const y = world.terrain.surface(-1, 0)
  expect(world.set(-1, y, 0, Block.Air)).toBe(true)
  expect(applyReply(world, reply)).toBe(false)
  world.remove(-1, 0)
  const reloaded = world.request(-1, 0)
  world.acceptData(-1, 0, reloaded.revision, world.terrain.generate(-1, 0))
  expect(world.read(-1, y, 0)).toBe(Block.Air)
  expect(applyReply(world, reply)).toBe(false)
  expect(applyReply(new World('east', SEED), reply)).toBe(false)
})

test('neighbor arrivals and boundary edits invalidate only the affected seam', () => {
  const world = new World('west', SEED)
  const west = world.request(-1, 0)
  world.acceptData(-1, 0, west.revision, world.terrain.generate(-1, 0))
  const before = west.revision
  const east = world.request(0, 0)
  world.acceptData(0, 0, east.revision, world.terrain.generate(0, 0))
  expect(west.revision).toBeGreaterThan(before)
  const loaded = west.revision
  world.set(0, world.terrain.surface(0, 0), 0, Block.Air)
  expect(west.revision).toBeGreaterThan(loaded)
})

test('a generation reply cannot repopulate an unloaded column or a different world', () => {
  const world = new World('west', SEED)
  const column = world.request(0, 0)
  const reply = { kind: 'generate', world: world.id, x: 0, z: 0, revision: column.revision, data: world.terrain.generate(0, 0) } as const
  world.remove(0, 0)
  expect(applyReply(world, reply)).toBe(false)
  const other = new World('east', SEED)
  other.request(0, 0)
  expect(applyReply(other, reply)).toBe(false)
})

test('restoring the generated block removes its formerly saved air override', () => {
  const world = new World('west', SEED)
  const original = world.request(-1, 0)
  world.acceptData(-1, 0, original.revision, world.terrain.generate(-1, 0))
  const y = world.terrain.surface(-1, 0)
  const ground = world.read(-1, y, 0)
  world.set(-1, y, 0, Block.Air)
  const loaded = new World('west', SEED, world.snapshot())
  const reloaded = loaded.request(-1, 0)
  loaded.acceptData(-1, 0, reloaded.revision, loaded.terrain.generate(-1, 0))
  expect(loaded.read(-1, y, 0)).toBe(Block.Air)
  expect(loaded.set(-1, y, 0, ground)).toBe(true)
  expect(loaded.snapshot()).toHaveLength(0)
})
