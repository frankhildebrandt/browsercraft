import { atlasPixels, CHANNEL_BYTES, makeAtlas, PALETTE_BYTES, type AtlasPixels } from './atlas'
import { readAtlas, type AtlasRequest } from './atlas-store'

/** Canvas upload has copied the three maps. The small palette remains in use by the terrain renderer. */
function storeInBackground(version: string, pixels: AtlasPixels) {
  let worker: Worker | undefined
  try {
    worker = new Worker(new URL('./atlas-cache.worker.ts', import.meta.url), { type: 'module' })
    worker.onerror = worker.onmessageerror = () => worker?.terminate()
    worker.postMessage({ version, pixels } satisfies AtlasRequest,
      [pixels.color.buffer, pixels.normal.buffer, pixels.emissive.buffer])
  } catch {
    worker?.terminate()
  }
}

function canCache() {
  try {
    return !!globalThis.indexedDB && typeof DecompressionStream !== 'undefined'
  } catch {
    return false
  }
}

/** Each published build has its own ID. Development and scene captures always render current recipes. */
export async function loadAtlas(version: string) {
  if (!version || !canCache()) return makeAtlas()
  const saved = await readAtlas(version, CHANNEL_BYTES, PALETTE_BYTES)
  if (saved) return makeAtlas(saved)
  const pixels = atlasPixels()
  const atlas = makeAtlas(pixels)
  if (typeof Worker !== 'undefined' && typeof CompressionStream !== 'undefined') storeInBackground(version, pixels)
  return atlas
}
