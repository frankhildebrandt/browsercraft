import type { WorldBiome } from './biomes'
import type { IslandLayout } from './island-admin'
import { islandMapData } from './island-map-data'
import { Terrain } from './terrain'

export type IslandMapRequest = Omit<IslandLayout, 'biome'> & { biome: WorldBiome; generator: number }

const scope = self as DedicatedWorkerGlobalScope
scope.onmessage = ({ data }: MessageEvent<IslandMapRequest>) => {
  const { seed, generator, width, depth, shape, biome } = data
  const result = islandMapData(new Terrain(seed, generator, width, shape, biome, depth))
  scope.postMessage(result, [result.pixels.buffer, result.heights.buffer])
}
