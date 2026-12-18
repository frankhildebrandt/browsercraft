import { islandMapData } from './island-map-data'
import { Terrain, type TerrainLayout } from './terrain'

export type IslandMapRequest = TerrainLayout

const scope = self as DedicatedWorkerGlobalScope
scope.onmessage = ({ data }: MessageEvent<IslandMapRequest>) => {
  const result = islandMapData(Terrain.fromLayout(data))
  scope.postMessage(result, [result.pixels.buffer, result.heights.buffer])
}
