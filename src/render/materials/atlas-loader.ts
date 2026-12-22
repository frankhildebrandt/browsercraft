import { ATLAS_PARTS, atlasPixels, makeAtlas, type AtlasPixels } from './atlas'
import type { AtlasRequest } from './atlas.worker'

/** Paint one part in its own worker, or here when workers are unavailable. The worker closes itself once it has saved. */
function loadPart(part: number, cached: boolean) {
  return new Promise<AtlasPixels>(resolve => {
    const paintHere = () => resolve(atlasPixels(part, ATLAS_PARTS))
    try {
      const worker = new Worker(new URL('./atlas.worker.ts', import.meta.url), { type: 'module' })
      worker.onmessage = ({ data }: MessageEvent<AtlasPixels>) => resolve(data)
      worker.onerror = worker.onmessageerror = paintHere
      worker.postMessage({ part, parts: ATLAS_PARTS, cached } satisfies AtlasRequest)
    } catch {
      paintHere()
    }
  })
}

/** Build the block atlas in the background. Only a published build may reuse saved tiles; development repaints them. */
export async function loadAtlas(cached: boolean) {
  return makeAtlas(await Promise.all(Array.from({ length: ATLAS_PARTS }, (_, part) => loadPart(part, cached))))
}
