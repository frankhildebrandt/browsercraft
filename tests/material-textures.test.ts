import { IDBFactory } from 'fake-indexeddb'
import { afterEach, expect, test, vi } from 'vitest'
import { TextureStore } from 'slop3.js/materials/cache'
import { hiresPixels } from '../src/render/materials/hires-pixels'
import { BlockSurfaceDetail } from '../src/render/block-surface-detail'
import { readAtlas, saveAtlas } from '../src/render/materials/atlas-store'

afterEach(() => vi.unstubAllGlobals())

const pixels = {
  color: new Uint8ClampedArray([215, 0, 34, 0, 49, 8, 42, 255]),
  normal: new Uint8ClampedArray([137, 126, 75, 200, 131, 124, 99, 164]),
  emissive: new Uint8ClampedArray([0, 0, 0, 255, 255, 199, 110, 255]),
  palette: new Uint8Array([153, 17, 1]),
}

test('cached atlas bytes survive a release reload and never cross a version or layout change', async () => {
  vi.stubGlobal('indexedDB', new IDBFactory())
  expect(await readAtlas('a', 8, 3)).toBeUndefined()
  expect(await saveAtlas({ version: 'a', pixels })).toBe(true)
  expect(await readAtlas('a', 8, 3)).toEqual(pixels)
  expect(await readAtlas('a', 8, 4)).toBeUndefined()
  expect(await readAtlas('a', 4, 3)).toBeUndefined()
  expect(await readAtlas('b', 8, 3)).toBeUndefined()
  expect(await saveAtlas({ version: 'b', pixels })).toBe(true)
  expect(await readAtlas('a', 8, 3)).toBeUndefined()
  expect(await readAtlas('b', 8, 3)).toEqual(pixels)
})

test('corrupt compressed data or unavailable storage trigger a cache miss', async () => {
  vi.stubGlobal('indexedDB', new IDBFactory())
  const store = new TextureStore('browsercraft/blocks', 100)
  await store.save('corrupt', { color: new Uint8Array([12]) })
  expect(await readAtlas('corrupt', 8, 3)).toBeUndefined()
  vi.stubGlobal('indexedDB', undefined)
  expect(await readAtlas('a', 8, 3)).toBeUndefined()
  expect(await saveAtlas({ version: 'a', pixels })).toBe(false)
})

test('switching detail levels reuses CPU pixels and recreates disposed GPU textures', () => {
  const detail = new BlockSurfaceDetail({ bake: hiresPixels })
  detail.select(256, 4)
  const first = detail.texture!
  const disposed = vi.fn()
  first.addEventListener('dispose', disposed)
  detail.select(512, 8)
  expect(disposed).toHaveBeenCalledOnce()
  expect(detail.texture!.image.data).not.toBe(first.image.data)
  detail.select(0, 4)
  expect(detail.texture).toBeNull()
  detail.select(256, 16)
  expect(detail.texture).not.toBe(first)
  expect(detail.texture!.image.data).toBe(first.image.data)
  expect(detail.texture!.anisotropy).toBe(16)
  detail.select(0, 4)
})
