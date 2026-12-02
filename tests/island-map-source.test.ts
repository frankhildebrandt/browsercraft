import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { Session } from '../src/game/session'
import { IslandMap } from '../src/ui/island-map'
import { IslandMapSource } from '../src/ui/island-map-source'
import type { IslandMapData } from '../src/world/island-map-data'
import type { IslandMapRequest } from '../src/world/island-map.worker'
import { Terrain } from '../src/world/terrain'

class MapWorker {
  static requests: [MapWorker, IslandMapRequest][] = []
  onmessage?: (event: { data: IslandMapData }) => void
  onerror?: () => void
  terminate = vi.fn()
  postMessage(request: IslandMapRequest) { MapWorker.requests.push([this, request]) }
}

const island = (seed: string) => ({ seed, terrain: new Terrain(seed, 70, 1024, 'oval', 'temperate', 2048) })
const raster: IslandMapData = { side: 1, rows: 1, pixels: new Uint8ClampedArray(4), heights: new Int16Array(1) }

beforeEach(() => { vi.stubGlobal('Worker', MapWorker) })
afterEach(() => {
  MapWorker.requests = []
  vi.unstubAllGlobals()
})

test('both maps share the in-flight and completed raster of the same island', async () => {
  const source = new IslandMapSource(), world = island('Birkenhafen')
  const pending = source.load(world)
  expect(source.load(world)).toBe(pending)
  const [[worker, request]] = MapWorker.requests
  expect(request).toEqual({ seed: world.seed, generator: 70, width: 1024, depth: 2048, biome: 'temperate', shape: 'oval' })
  worker.onmessage?.({ data: raster })
  expect(await pending).toBe(raster)
  expect(source.load(world)).toBe(pending)
  expect(MapWorker.requests).toHaveLength(1)
  expect(worker.terminate).toHaveBeenCalledOnce()
})

test('changing islands cancels old consumers and discards late worker events', async () => {
  const source = new IslandMapSource(), next = island('Silberbucht')
  const first = source.load(island('Birkenhafen'))
  const [[oldWorker]] = MapWorker.requests
  const current = source.load(next)
  oldWorker.onmessage?.({ data: raster })
  oldWorker.onerror?.()
  await expect(first).rejects.toMatchObject({ name: 'AbortError' })
  expect(oldWorker.terminate).toHaveBeenCalledOnce()
  expect(source.load(next)).toBe(current)
  const [worker] = MapWorker.requests[1]
  worker.onmessage?.({ data: raster })
  expect(await current).toBe(raster)
})

test('leaving an island settles pending requests and releases the cached terrain', async () => {
  const source = new IslandMapSource(), world = island('Birkenhafen')
  const pending = source.load(world)
  source.clear()
  await expect(pending).rejects.toMatchObject({ name: 'AbortError' })
  const retry = source.load(world)
  expect(MapWorker.requests).toHaveLength(2)
  MapWorker.requests[1][0].onmessage?.({ data: raster })
  expect(await retry).toBe(raster)
  source.clear()
  const fresh = source.load(world)
  expect(fresh).not.toBe(retry)
  MapWorker.requests[2][0].onmessage?.({ data: raster })
  expect(await fresh).toBe(raster)
})

test('loading after a worker failure retries the same terrain', async () => {
  const source = new IslandMapSource(), world = island('Birkenhafen')
  const failed = source.load(world)
  const [[worker]] = MapWorker.requests
  worker.onerror?.()
  await expect(failed).rejects.toThrow()
  expect(worker.terminate).toHaveBeenCalledOnce()
  const retry = source.load(world)
  expect(MapWorker.requests).toHaveLength(2)
  MapWorker.requests[1][0].onmessage?.({ data: raster })
  expect(await retry).toBe(raster)
})

test('closing the full map leaves its shared worker alive and only paints the latest opening', async () => {
  const getContext = vi.fn(() => null)
  const panel = { addEventListener() {}, replaceChildren() {} }
  vi.stubGlobal('document', { getElementById: () => panel, createElement: () => ({ getContext }) })
  vi.stubGlobal('ResizeObserver', class { observe() {} })
  vi.stubGlobal('requestAnimationFrame', () => 1)
  vi.stubGlobal('cancelAnimationFrame', () => {})
  const source = new IslandMapSource(), map = new IslandMap(() => {}, source)
  const session = new Session('full-map', 'Birkenhafen', 'Birkenhafen', 'free')
  session.world.expectSurvey()

  map.show(session)
  map.hide()
  const [[worker]] = MapWorker.requests
  expect(worker.terminate).not.toHaveBeenCalled()
  worker.onmessage?.({ data: raster })
  await source.load(session.world)
  expect(getContext).not.toHaveBeenCalled()

  map.show(session)
  map.hide()
  map.show(session)
  await source.load(session.world)
  expect(getContext).toHaveBeenCalledOnce()
  expect(MapWorker.requests).toHaveLength(1)
})
