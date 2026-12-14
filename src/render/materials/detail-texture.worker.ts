import { detailPixels, type DetailRequest } from './detail-pixels'
import { loadHiRes } from './hires-cache'

type Job = DetailRequest & { hires: boolean; version: string }
const scope: DedicatedWorkerGlobalScope = self as unknown as DedicatedWorkerGlobalScope
scope.onmessage = async ({ data }: MessageEvent<Job>) => {
  try {
    const pixels = data.hires ? await loadHiRes(data, data.version) : detailPixels(data)
    scope.postMessage(pixels, [pixels.buffer])
  } catch {
    scope.postMessage(null)
  }
}
