import { TextureStore } from 'slop3.js/materials/cache'
import type { DetailRequest } from './detail-pixels'
import { hiresSide } from './hires-layout'
import { hiresPixels } from './hires-pixels'

const store = new TextureStore<{ pixels: Uint8Array<ArrayBuffer> }>('browsercraft/hires', 4 * hiresSide(1024) ** 2)

/** Keep only the last release atlas. A denied or full database must never block rendering. */
export async function loadHiRes({ size, tiles, families }: DetailRequest, version: string) {
  if (!version) return hiresPixels(size, tiles, families)
  const key = [version, tiles, size].join('/')
  const cached = await store.load(key)
  if (cached?.pixels instanceof Uint8Array && cached.pixels.length === 4 * hiresSide(size) ** 2) return cached.pixels
  const pixels = hiresPixels(size, tiles, families)
  await store.save(key, { pixels })
  return pixels
}
