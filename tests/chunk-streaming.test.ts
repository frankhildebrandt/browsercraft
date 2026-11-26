import { afterEach, expect, test, vi } from 'vitest'
import { VoyageChunks } from '../src/game/voyage-chunks'
import { Block } from '../src/world/block-ids'
import { ChunkManager } from '../src/world/chunk-manager'
import { AREA, SIZE } from '../src/world/grid'
import type { ChunkReply, ChunkRequest } from '../src/world/jobs'
import { nearMeshHeight } from '../src/world/mesh/priority'
import { MeshSnapshotReceiver } from '../src/world/mesh-snapshots'
import { World } from '../src/world/world'

class ChunkWorker {
  static requests: [ChunkWorker, ChunkRequest][] = []
  private readonly snapshots = new MeshSnapshotReceiver()
  onmessage?: (event: { data: ChunkReply }) => void
  postMessage(job: ChunkRequest) { ChunkWorker.requests.push([this, job]) }
  terminate() {}

  static complete() {
    const [worker, job] = this.requests.shift()!
    if (job.kind === 'generate') {
      const data = new Uint16Array(AREA * SIZE).fill(Block.Stone)
      worker.onmessage?.({ data: { ...job, data, oceanFloor: null, sections: new Map() } })
    } else if (job.kind === 'preview') {
      worker.onmessage?.({ data: { kind: 'preview', world: job.world, view: { eye: [.5, 160, .5], yaw: 0, pitch: 0, shot: 'inland' } } })
    } else {
      if (!worker.snapshots.resolve(job)[0]) throw new Error('Missing center column in mesh worker.')
      const deferred = job.pass?.kind === 'surface' && !nearMeshHeight(-10, job.pass.eyeY) ? [-10] : undefined
      worker.onmessage?.({ data: { ...job, sections: [], deferred,
        ...(job.pass?.kind === 'depth' ? { depth: true } : {}) } })
    }
    return job
  }
}

function settle(tick: () => void, done: () => boolean, check?: (job: ChunkRequest) => void) {
  for (let frame = 0; frame < 300; frame++) {
    while (ChunkWorker.requests.length) {
      const job = ChunkWorker.complete()
      check?.(job)
    }
    tick()
    if (done() && !ChunkWorker.requests.length) return
  }
  throw new Error('Chunk fixtures did not settle')
}

afterEach(() => {
  vi.unstubAllGlobals()
  ChunkWorker.requests = []
})

test('world entry publishes surfaces and defers deep geometry until the player descends', () => {
  vi.stubGlobal('Worker', ChunkWorker)
  vi.stubGlobal('navigator', { hardwareConcurrency: 4 })
  const world = new World('stream', 'Morgenbucht')
  const events: string[] = []
  let overviewDrawn = false
  const stream = new ChunkManager(world, {
    setColumn: (x, z) => events.push(`surface:${x},${z}`),
    appendColumn: (x, z) => events.push(`depth:${x},${z}`),
    removeColumn: () => {},
  }, () => {}, () => overviewDrawn)
  const above = () => stream.update([.5, 160, .5], 2)
  const below = () => stream.update([.5, -160, .5], 2)
  settle(above, () => stream.loaded === 9, job => expect(job.kind).toBe('generate'))
  expect(stream.loaded).toBe(9)
  expect(events).toHaveLength(0)

  overviewDrawn = true
  settle(above, () => stream.pending === 0)
  expect(events[0]).toBe('surface:0,0')
  expect(events.every(event => event.startsWith('surface:'))).toBe(true)
  expect(events).toHaveLength(25)
  expect(stream.pending).toBe(0)
  expect(stream.meshInputBytes).toBeLessThan(25 * 9 * AREA * SIZE * Uint16Array.BYTES_PER_ELEMENT / 2)

  settle(below, () => stream.pending === 0)
  expect(events.slice(25).every(event => event.startsWith('depth:'))).toBe(true)
  expect(events).toHaveLength(50)
  expect(stream.pending).toBe(0)
  stream.dispose()
})

test('an edit invalidates a scheduled deeper pass and rebuilds the surface at the current height', () => {
  vi.stubGlobal('Worker', ChunkWorker)
  const world = new World('stream', 'Morgenbucht')
  const surface = vi.fn(), append = vi.fn()
  const stream = new ChunkManager(world, { setColumn: surface, appendColumn: append, removeColumn: () => {} }, () => {})
  const above = () => stream.update([.5, 160, .5], 0)
  const below = () => stream.update([.5, -160, .5], 0)
  settle(above, () => stream.pending === 0)
  expect(surface).toHaveBeenCalledTimes(1)
  below()
  expect(world.set(1, 9, 1, Block.Air)).toBe(true)
  const old = ChunkWorker.complete()
  expect(old.kind === 'mesh' && old.pass?.kind).toBe('depth')
  below()
  expect(append).not.toHaveBeenCalled()
  const replacement = ChunkWorker.complete()
  expect(replacement.kind === 'mesh' && replacement.pass).toEqual({ kind: 'surface', eyeY: -160 })
  below()
  expect(surface).toHaveBeenCalledTimes(2)
  expect(stream.pending).toBe(0)
  stream.dispose()
})

test('a voyage builds the landing in workers and hands over the same meshes without regenerating', () => {
  vi.stubGlobal('Worker', ChunkWorker)
  const world = new World('landing', 'Morgenbucht', [], undefined, false)
  const staged = new VoyageChunks(world)
  const dock = world.dock.position
  const publish = vi.fn(), fail = vi.fn()
  settle(() => staged.update(), () => [...world.columns.values()].every(column => column.revision === column.meshed))
  const manager = staged.attach({ setColumn: publish, appendColumn: vi.fn(), removeColumn: vi.fn() }, fail)!
  expect(publish.mock.calls.length).toBeGreaterThanOrEqual(9)
  expect(manager.pending).toBe(0)
  staged.cancel()
  manager.update(dock, 2)
  expect(ChunkWorker.requests).toHaveLength(0)
  expect(fail).not.toHaveBeenCalled()
  manager.dispose()
})

test('preview cameras and meshes are published by frame ticks, with one new mesh reply per tick', () => {
  vi.stubGlobal('Worker', ChunkWorker)
  const world = new World('preview', 'Morgenbucht', [], undefined, false)
  const surface = vi.fn(), camera = vi.fn()
  const stream = new ChunkManager(world, { setColumn: surface, removeColumn: () => {} }, () => {})
  stream.requestPreview(camera)
  expect(ChunkWorker.complete().kind).toBe('preview')
  expect(camera).not.toHaveBeenCalled()
  stream.update(undefined, 1)
  expect(camera).toHaveBeenCalledOnce()
  const tick = () => {
    const published = surface.mock.calls.length
    stream.update([.5, 160, .5], 1)
    expect(surface.mock.calls.length - published).toBeLessThanOrEqual(1)
  }
  tick()
  settle(tick, () => stream.pending === 0)
  expect(surface).toHaveBeenCalledTimes(9)
  stream.dispose()
})
