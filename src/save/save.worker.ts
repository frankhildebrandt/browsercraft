import type { SaveReply, SaveRequest } from './browser-saves'
import { SaveService } from './save-service'

const scope = self as DedicatedWorkerGlobalScope
const saves = new SaveService()

function run(request: SaveRequest) {
  switch (request.operation) {
    case 'list': return saves.list()
    case 'load': return saves.load(...request.args)
    case 'loadIsland': return saves.loadIsland(...request.args)
    case 'put': return saves.put(...request.args)
    case 'transfer': return saves.transfer(...request.args)
  }
}

scope.onmessage = async ({ data }: MessageEvent<SaveRequest>) => {
  const started = performance.now()
  const { id } = data
  try {
    const value = await run(data)
    scope.postMessage({ id, value, ms: performance.now() - started } satisfies SaveReply)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Der Spielstand konnte nicht verarbeitet werden.'
    scope.postMessage({ id, error: message, ms: performance.now() - started } satisfies SaveReply)
  }
}
