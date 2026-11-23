import { afterEach, expect, test, vi } from 'vitest'
import { Block } from '../src/world/block-ids'
import { ChunkManager } from '../src/world/chunk-manager'
import { AREA, SIZE } from '../src/world/grid'
import type { Job, Reply } from '../src/world/jobs'
import { World } from '../src/world/world'

class ChunkWorker {
  static requests: [ChunkWorker, Job][] = []
  onmessage?: (event: { data: Reply }) => void
  postMessage(job: Job) { ChunkWorker.requests.push([this, job]) }
  terminate() {}

  static complete() {
    const [worker, job] = this.requests.shift()!
    if (job.kind === 'generate') {
      const data = new Uint16Array(AREA * SIZE).fill(Block.Stone)
      worker.onmessage?.({ data: { ...job, data, oceanFloor: null } })
    } else {
      worker.onmessage?.({ data: { ...job, sections: [], deferred: job.pass?.kind === 'surface' ? [-10] : undefined,
        ...(job.pass?.kind === 'depth' ? { depth: true } : {}) } })
    }
    return job
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
  ChunkWorker.requests = []
})

test('world entry preloads data, then publishes initial surfaces before background depth', () => {
  vi.stubGlobal('Worker', ChunkWorker)
  const world = new World('stream', 'Morgenbucht')
  const events: string[] = []
  let overviewDrawn = false
  const stream = new ChunkManager(world, {
    setColumn: (x, z) => events.push(`surface:${x},${z}`),
    appendColumn: (x, z) => events.push(`depth:${x},${z}`),
    removeColumn: () => {},
  }, () => {}, () => overviewDrawn)
  stream.update([.5, 160, .5], 2)
  while (ChunkWorker.requests.length) expect(ChunkWorker.complete().kind).toBe('generate')
  expect(stream.loaded).toBe(9)
  expect(events).toHaveLength(0)

  overviewDrawn = true
  stream.update([.5, 160, .5], 2)
  while (ChunkWorker.requests.length) ChunkWorker.complete()
  expect(events[0]).toBe('surface:0,0')
  expect(events.slice(0, 25).every(event => event.startsWith('surface:'))).toBe(true)
  expect(events.slice(25).every(event => event.startsWith('depth:'))).toBe(true)
  expect(events).toHaveLength(50)
  expect(stream.pending).toBe(0)
  stream.dispose()
})

test('an edit invalidates a scheduled deeper pass and keeps the full rebuild authoritative', () => {
  vi.stubGlobal('Worker', ChunkWorker)
  const world = new World('stream', 'Morgenbucht')
  const surface = vi.fn(), append = vi.fn()
  const stream = new ChunkManager(world, { setColumn: surface, appendColumn: append, removeColumn: () => {} }, () => {})
  stream.update([.5, 160, .5], 0)
  ChunkWorker.complete()
  ChunkWorker.complete()
  expect(surface).toHaveBeenCalledTimes(1)
  expect(world.set(1, 9, 1, Block.Air)).toBe(true)
  const old = ChunkWorker.complete()
  expect(old.kind === 'mesh' && old.pass?.kind).toBe('depth')
  expect(append).not.toHaveBeenCalled()
  const replacement = ChunkWorker.complete()
  expect(replacement.kind === 'mesh' && replacement.pass).toBeUndefined()
  expect(surface).toHaveBeenCalledTimes(2)
  expect(stream.pending).toBe(0)
  stream.dispose()
})
