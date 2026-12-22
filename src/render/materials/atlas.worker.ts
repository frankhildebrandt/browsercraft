import { atlasPixels } from './atlas'
import { AtlasStore } from './atlas-store'

export interface AtlasRequest { part: number; parts: number; cached: boolean }

const scope = self as unknown as DedicatedWorkerGlobalScope

/** The file name of a published worker contains the hash of its code, and with it of every tile recipe. */
const revision = () => scope.location.pathname.split('/').pop()!

scope.onmessage = async ({ data: { part, parts, cached } }: MessageEvent<AtlasRequest>) => {
  const store = cached ? new AtlasStore(part, parts, revision()) : undefined
  const saved = await store?.load()
  const pixels = saved ?? atlasPixels(part, parts)
  scope.postMessage(pixels)
  if (!saved) await store?.save(pixels)
  scope.close()
}
