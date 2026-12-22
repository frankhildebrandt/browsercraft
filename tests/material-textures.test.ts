import { IDBFactory } from 'fake-indexeddb'
import { afterEach, expect, test, vi } from 'vitest'
import { TextureStore } from 'slop3.js/materials/cache'
import { hiresPixels } from '../src/render/materials/hires-pixels'
import { BlockSurfaceDetail } from '../src/render/block-surface-detail'
import { atlasPixels, partBytes } from '../src/render/materials/atlas'
import { AtlasStore } from '../src/render/materials/atlas-store'

afterEach(() => vi.unstubAllGlobals())

const PARTS = 28

function flatPart(value: number) {
  const { channel, palette } = partBytes(3, PARTS)
  return { color: new Uint8ClampedArray(channel).fill(value), normal: new Uint8ClampedArray(channel).fill(137),
    emissive: new Uint8ClampedArray(channel).fill(255), palette: new Uint8Array(palette).fill(17) }
}

test('a part paints the same pixels for its tile rows no matter how many workers share the atlas', () => {
  const alone = atlasPixels(1, PARTS)
  const shared = atlasPixels(1, PARTS / 2)
  expect(shared.color.length).toBe(2 * alone.color.length)
  for (const channel of ['color', 'normal', 'emissive', 'palette'] as const) {
    expect(Buffer.from(shared[channel].buffer, 0, alone[channel].length).equals(Buffer.from(alone[channel].buffer))).toBe(true)
  }
  expect(alone.color.some(Boolean)).toBe(true)
})

test('saved atlas parts survive a reload and never cross a revision or another division', async () => {
  vi.stubGlobal('indexedDB', new IDBFactory())
  const store = (revision: string, part = 3) => new AtlasStore(part, PARTS, revision)
  expect(await store('a').load()).toBeUndefined()
  expect(await store('a').save(flatPart(8))).toBe(true)
  expect((await store('a').load())?.color[5]).toBe(8)
  expect(await store('a', 4).load()).toBeUndefined()
  expect(await store('b').load()).toBeUndefined()
  expect(await store('b').save(flatPart(9))).toBe(true)
  expect(await store('a').load()).toBeUndefined()
  expect((await store('b').load())?.color[5]).toBe(9)
})

test('incomplete or corrupt parts and unavailable storage trigger a cache miss', async () => {
  vi.stubGlobal('indexedDB', new IDBFactory())
  const store = new AtlasStore(3, PARTS, 'a')
  const saved = new TextureStore(`browsercraft/blocks/3-${PARTS}`, 100)
  await saved.save('a', { color: new Uint8Array([12]) })
  expect(await store.load()).toBeUndefined()
  await store.save({ ...flatPart(8), palette: new Uint8Array(4) })
  expect(await store.load()).toBeUndefined()
  vi.stubGlobal('indexedDB', undefined)
  expect(await store.load()).toBeUndefined()
  expect(await store.save(flatPart(8))).toBe(false)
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
