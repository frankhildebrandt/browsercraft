import { IDBFactory } from 'fake-indexeddb'
import { TextureStore } from 'slop3.js/materials/cache'
import { afterEach, expect, test, vi } from 'vitest'
import { BlockSurfaceDetail } from '../src/render/block-surface-detail'
import { loadHiRes } from '../src/render/materials/hires-cache'
import { hiresSide } from '../src/render/materials/hires-layout'
import * as generator from '../src/render/materials/hires-pixels'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

class DetailWorker {
  postMessage = vi.fn()
  terminate = vi.fn()
  onmessage!: (event: { data: Uint8Array }) => void
  onerror!: () => void
}

function background() {
  const jobs: DetailWorker[] = []
  vi.stubGlobal('Worker', class extends DetailWorker {
    constructor() { super(); jobs.push(this) }
  })
  return { detail: new BlockSurfaceDetail({ version: 'test' }), jobs }
}

const atlas = (size: number) => new Uint8Array(4 * hiresSide(size) ** 2)

test('switching between grain and HiRes cancels obsolete workers even at the same resolution', () => {
  const { detail, jobs } = background()
  const states: string[] = []
  detail.onChange = () => states.push(detail.pending ? 'loading' : detail.highResolution ? 'hires' : 'base')
  detail.select(256, 4)
  detail.select(256, 4, true)
  expect(jobs[0].terminate).toHaveBeenCalledOnce()
  expect(jobs[1].postMessage.mock.calls[0][0]).toMatchObject({ size: 256, hires: true, version: 'test' })
  jobs[0].onerror()
  jobs[0].onmessage({ data: new Uint8Array(256 ** 2 * 4) })
  expect(detail.texture).toBeNull()
  expect(detail.pending).toBe(true)
  detail.select(256, 16, true)
  expect(jobs).toHaveLength(2)
  const pixels = atlas(256)
  jobs[1].onmessage({ data: pixels })
  expect(detail.resolution).toBe(256)
  expect(detail.texture!.image.width).toBe(hiresSide(256))
  expect(detail.texture!.anisotropy).toBe(16)
  expect(jobs[1].terminate).toHaveBeenCalledOnce()
  const dispose = vi.spyOn(detail.texture!, 'dispose')
  detail.select(1024, 4, true)
  expect(dispose).toHaveBeenCalledOnce()
  detail.select(0, 4)
  expect(jobs[2].terminate).toHaveBeenCalledOnce()
  jobs[2].onerror()
  expect(detail.texture).toBeNull()
  detail.select(256, 8, true)
  expect(jobs).toHaveLength(3)
  expect(detail.texture!.image.data).toBe(pixels)
  expect(states.slice(-4)).toEqual(['hires', 'loading', 'base', 'hires'])
})

test('failed and incomplete HiRes jobs use grain without poisoning the material cache', () => {
  const { detail, jobs } = background()
  detail.select(512, 4, true)
  jobs[0].onerror()
  expect(detail.resolution).toBe(256)
  expect(detail.highResolution).toBe(false)
  detail.select(256, 4, true)
  jobs[1].onmessage({ data: new Uint8Array(12) })
  expect(detail.texture!.image.width).toBe(256)
  expect(detail.pending).toBe(false)
  detail.select(512, 4, true)
  expect(detail.pending).toBe(true)
  expect(jobs).toHaveLength(3)
})

test('only the last complete HiRes release and size are cached, development always regenerates', async () => {
  vi.stubGlobal('indexedDB', new IDBFactory())
  const bake = vi.spyOn(generator, 'hiresPixels').mockImplementation(size => atlas(size).fill(125))
  const request = { size: 256, tiles: 1, families: new Uint8Array([1]) } as const
  const store = new TextureStore('browsercraft/hires', 4 * hiresSide(1024) ** 2)
  await store.save('a/1/256', { pixels: new Uint8Array(4) })
  const first = await loadHiRes(request, 'a')
  expect(first).toHaveLength(4 * hiresSide(256) ** 2)
  first[0] = 10
  expect((await loadHiRes(request, 'a'))[0]).toBe(125)
  expect(bake).toHaveBeenCalledOnce()
  await loadHiRes(request, 'b')
  expect(await store.load('a/1/256')).toBeUndefined()
  await loadHiRes({ ...request, size: 512 }, 'b')
  expect(await store.load('b/1/256')).toBeUndefined()
  expect(bake).toHaveBeenCalledTimes(3)
  await loadHiRes(request, '')
  vi.stubGlobal('indexedDB', undefined)
  await loadHiRes(request, 'b')
  expect(bake).toHaveBeenCalledTimes(5)
})
