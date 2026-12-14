import { saveAtlas, type AtlasRequest } from './atlas-store'

const scope = self as unknown as DedicatedWorkerGlobalScope
scope.onmessage = async ({ data }: MessageEvent<AtlasRequest>) => {
  await saveAtlas(data)
  scope.close()
}
