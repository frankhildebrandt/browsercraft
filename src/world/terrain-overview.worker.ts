import { Terrain } from './terrain'
import type { IslandOutline } from './island-outlines'
import type { IslandWidth } from './island-size'
import type { IslandBiome } from './biomes'
import type { LodQuality } from './lod-quality'
import { forestOverview } from './forest-overview'
import type { ForestBatch } from './forest-overview'
import { terrainOverview } from './terrain-overview'
import type { TerrainOverview } from './terrain-overview'
import { LEGACY_ISLAND_WIDTH } from './grid'
import { surveyIsland, type IslandSurveyData } from './island-survey'

export interface OverviewRequest {
  seed: string
  generator: number
  width: IslandWidth
  depth: IslandWidth
  shape: IslandOutline
  biome: IslandBiome
  palette: Uint8Array
  quality: LodQuality
  boot: boolean
  survey: boolean
}

export interface OverviewReply {
  terrain?: TerrainOverview
  forest?: ForestBatch[]
  survey?: IslandSurveyData
  surveyMs?: number
  final: boolean
}

const scope = self as DedicatedWorkerGlobalScope
function publish(mesh: TerrainOverview | undefined, final: boolean, forest?: ForestBatch[]) {
  const transfer = mesh ? [mesh.positions.buffer, mesh.normals.buffer, mesh.colors.buffer, mesh.indices.buffer, mesh.depth.buffer, mesh.snowRetention.buffer,
    mesh.appearance.albedo.buffer, mesh.appearance.elevation.buffer,
    mesh.edges.eastWest.buffer, mesh.edges.northSouth.buffer] : []
  scope.postMessage({ terrain: mesh, forest, final } satisfies OverviewReply,
    [...transfer, ...(forest ?? []).map(batch => batch.instances.buffer)])
}

scope.onmessage = ({ data: { seed, generator, width, depth, shape, biome, palette, quality, boot, survey } }: MessageEvent<OverviewRequest>) => {
  const terrain = new Terrain(seed, generator, width, shape, biome, depth)
  if (survey) {
    const started = performance.now()
    const data = surveyIsland(terrain)
    scope.postMessage({ survey: data, surveyMs: performance.now() - started, final: false } satisfies OverviewReply,
      [...data.constructions.map(tile => tile.runs.buffer), data.paths.buffer, data.cuts.buffer, ...data.landmarks.map(site => site.volumes.buffer)])
  }
  const span = Math.max(width, depth)
  const regional = span > LEGACY_ISLAND_WIDTH
  const fastStart = boot && (regional || span >= 1024 && (quality === 'ultra' || quality === 'cinematic'))
  const first = regional && (quality === 'low' || quality === 'standard') ? quality : regional ? 'low' : 'standard'
  if (fastStart) publish(terrainOverview(terrain, palette, first), false)
  const forest = forestOverview(terrain, quality)
  publish(fastStart && first === quality ? undefined : terrainOverview(terrain, palette, quality), true, forest)
}
