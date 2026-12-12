import { expect, test } from 'vitest'
import { applyReply } from '../src/world/jobs'
import { World } from '../src/world/world'
import { Block } from '../src/world/blocks'
import { AREA, HEIGHT, SIZE, chunkOf, columnIndex } from '../src/world/grid'
import { MeshPublication } from '../src/world/mesh-publication'
import { GeneratedColumns } from '../src/world/generated-columns'
import { continuousSea } from '../src/world/mesh/open-sea'
import { WATERLINE } from '../src/world/ocean'
const SEED = 'Morgenbucht'

test('exposing a face on a chunk seam publishes both current meshes together', () => {
  const world = new World('mine', SEED)
  const commits: number[] = []
  const publication = new MeshPublication(x => commits.push(x))
  world.onMeshOpening = columns => publication.join(columns)
  const west = world.request(-1, 0), east = world.request(0, 0)
  const data = new Uint16Array(AREA * SIZE)
  data[columnIndex(15, 5, 8)] = Block.Stone
  world.acceptData(-1, 0, west.revision, data)
  world.acceptData(0, 0, east.revision, new Uint16Array(AREA * SIZE).fill(Block.Stone))
  world.acceptMesh(-1, 0, west.revision)
  world.acceptMesh(0, 0, east.revision)
  expect(world.set(-1, 5, 8, Block.Air)).toBe(true)
  publication.accept(west, { revision: west.revision, sections: [] })
  expect(commits).toEqual([])
  world.set(-2, 5, 8, Block.Stone)
  publication.accept(east, { revision: east.revision, sections: [] })
  expect(commits).toEqual([])
  publication.accept(west, { revision: west.revision, sections: [] })
  expect(commits).toEqual([-1, 0])
})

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

test('cached surface data remains pristine when the active column has changed', () => {
  const world = new World('cached', SEED)
  const cache = new GeneratedColumns()
  const key = '-1,0'
  const source = world.terrain.generateColumn(-1, 0)
  cache.remember(key, source)
  const column = world.request(-1, 0)
  world.acceptData(-1, 0, column.revision, source.data, source.oceanFloor)
  const y = world.terrain.surface(-1, 0)
  const ground = world.read(-1, y, 0)
  expect(world.set(-1, y, 0, Block.Air)).toBe(true)
  world.remove(-1, 0)
  const reload = world.request(-1, 0)
  const saved = cache.get(key)!
  expect(saved.data[columnIndex(15, y, 0)]).toBe(ground)
  world.acceptData(-1, 0, reload.revision, saved.data, saved.oceanFloor)
  expect(world.read(-1, y, 0)).toBe(Block.Air)
  expect(cache.get(key)?.data[columnIndex(15, y, 0)]).toBe(ground)
})

test('the byte budget evicts the oldest unused generated column', () => {
  const column = { data: new Uint16Array([1]), oceanFloor: new Int16Array([-272]) }
  const cache = new GeneratedColumns(8)
  cache.remember('a', column)
  cache.remember('b', column)
  expect(cache.get('a')).toEqual(column)
  cache.remember('c', column)
  expect(cache.get('b')).toBeUndefined()
  expect(cache.get('a')).toEqual(column)
})

test('the generated cache splits long runs and retains independent 16-bit data within the encoded budget', () => {
  const cache = new GeneratedColumns(16)
  const data = new Uint16Array(65536).fill(0xffff)
  cache.remember('a', { data })
  data.fill(Block.Stone)
  cache.remember('b', { data })
  const saved = cache.get('a')!
  expect(saved.data.length).toBe(data.length)
  expect(saved.data.every(id => id === 0xffff)).toBe(true)
  saved.data.fill(0)
  expect(cache.get('a')!.data[65535]).toBe(0xffff)
  cache.remember('c', { data })
  expect(cache.get('b')).toBeUndefined()
  expect(cache.get('a')).toBeDefined()
})

test('a varied column stays within its raw budget when runs would be larger', () => {
  const data = Uint16Array.from({ length: AREA * SIZE }, (_, i) => i % 2 ? Block.Stone : Block.Flint)
  const cache = new GeneratedColumns(data.byteLength)
  cache.remember('a', { data })
  expect(cache.get('a')?.data).toEqual(data)
})

test('empty headroom fits into the generated cache and high edits restore into sparse sections', () => {
  const world = new World('height', SEED, [], undefined, false)
  const cache = new GeneratedColumns(AREA * SIZE * Uint16Array.BYTES_PER_ELEMENT)
  const generated = new Uint16Array(AREA * SIZE * 5)
  generated[columnIndex(2, 9, 3)] = Block.Stone
  cache.remember('0,0', { data: generated, oceanFloor: null, sections: new Map() })
  const original = cache.get('0,0')!
  expect(original.data).toEqual(generated)
  const column = world.request(0, 0)
  world.acceptData(0, 0, column.revision, original.data, original.oceanFloor, original.sections)
  expect(column.data?.length).toBe(AREA * SIZE)
  expect(world.set(2, HEIGHT - 1, 3, Block.Stone)).toBe(true)
  expect(column.sections.has(chunkOf(HEIGHT - 1))).toBe(true)
  expect(column.data?.length).toBe(AREA * SIZE)
  world.remove(0, 0)
  const restored = world.request(0, 0)
  const cached = cache.get('0,0')!
  expect(cached.sections?.size).toBe(0)
  world.acceptData(0, 0, restored.revision, cached.data, cached.oceanFloor, cached.sections)
  expect(world.read(2, HEIGHT - 1, 3)).toBe(Block.Stone)
  expect(world.read(2, 9, 3)).toBe(Block.Stone)
})

test('an open ocean column still uses the shared sea mesh after its air is trimmed', () => {
  const world = new World('sea', SEED, [], undefined, false)
  const column = world.request(0, 0)
  const data = new Uint16Array(AREA * SIZE * 4)
  data.fill(Block.Water, 0, AREA * (WATERLINE + 1))
  world.acceptData(0, 0, column.revision, data, new Int16Array(AREA).fill(-80), new Map())
  expect(world.meshData(0, 0)?.data.length).toBe(AREA * SIZE * 2)
  expect(continuousSea(world.meshData(0, 0)!)).toBe(true)
})

test('the seabed profile generated in the worker matches the original height query', () => {
  const world = new World('shore', '4e03c3c1a8b5674c', [], undefined, true, undefined, 2048, 'elbow', 'mondseen')
  for (const [x, z] of [[-16, 45], [-13, 45], [-2, 43]]) {
    const generated = world.terrain.generateColumn(x, z)
    expect(generated.oceanFloor ?? undefined).toEqual(world.terrain.underwaterFloors(x, z, generated.data))
  }
})
