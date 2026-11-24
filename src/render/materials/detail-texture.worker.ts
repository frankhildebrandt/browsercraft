import { detailPixels, type DetailRequest } from './detail-pixels'

const scope: DedicatedWorkerGlobalScope = self as unknown as DedicatedWorkerGlobalScope
scope.onmessage = ({ data }: MessageEvent<DetailRequest>) => {
  const pixels = detailPixels(data)
  scope.postMessage(pixels, [pixels.buffer])
}
