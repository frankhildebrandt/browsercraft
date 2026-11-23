import { Terrain } from './terrain'
import { forestOverview } from './forest-overview'
import type { IslandOutline } from './island-outlines'
import type { IslandWidth } from './island-size'
import type { IslandBiome } from './biomes'
import type { LodQuality } from './lod-quality'
import { terrainOverview } from './terrain-overview'
import type { IslandOverview } from './terrain-overview'

export interface OverviewRequest {
  seed: string
  generator: number
  width: IslandWidth
  shape: IslandOutline
  biome: IslandBiome
  palette: Uint8Array
  quality: LodQuality
}

const scope = self as DedicatedWorkerGlobalScope
scope.onmessage = ({ data: { seed, generator, width, shape, biome, palette, quality } }: MessageEvent<OverviewRequest>) => {
  const terrain = new Terrain(seed, generator, width, shape, biome)
  const mesh: IslandOverview = { ...terrainOverview(terrain, palette, quality), forest: forestOverview(terrain, quality) }
  scope.postMessage(mesh, [mesh.positions.buffer, mesh.normals.buffer, mesh.colors.buffer, mesh.indices.buffer, mesh.depth.buffer,
    ...mesh.forest.map(batch => batch.instances.buffer)])
}
