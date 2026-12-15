import { indexedNormals } from 'slop3.js/geometry'
import { terrainMesh, type TerrainRegion } from 'slop3.js/terrain/mesh'
import { LEGACY_ISLAND_WIDTH, SIZE } from './grid'
import { Block } from './block-ids'
import { noise } from './noise'
import { lodProfiles } from './lod-quality'
import type { LodQuality } from './lod-quality'
import { forestOverview } from './forest-overview'
import type { ForestBatch } from './forest-overview'
import { WATERLINE } from './ocean'
import type { Terrain } from './terrain'
import { faceTile } from './tiles'
import { terrainAppearance } from './terrain-appearance'
import type { TerrainAppearance } from './terrain-appearance'
import { SUBMERGED_EDGE, overviewEdges } from './overview-edges'
import type { OverviewEdges } from './overview-edges'
import { overviewRegionSize } from './overview-region'

export type { TerrainRegion } from 'slop3.js/terrain/mesh'

export interface TerrainOverview {
  positions: Float32Array<ArrayBuffer>
  normals: Float32Array<ArrayBuffer>
  snowRetention: Uint8Array<ArrayBuffer>
  colors: Uint8Array<ArrayBuffer>
  indices: Uint32Array<ArrayBuffer>
  regions: TerrainRegion[]
  depth: Uint8Array<ArrayBuffer>
  side: number
  rows: number
  appearance: TerrainAppearance
  edges: OverviewEdges
}

export type IslandOverview = TerrainOverview & { forest: ForestBatch[] }

export function islandOverview(terrain: Terrain, palette: Uint8Array, quality: LodQuality): IslandOverview {
  return { ...terrainOverview(terrain, palette, quality), forest: forestOverview(terrain, quality) }
}

export const OVERVIEW_WATER_DEPTH = 36

function needsDetail(a: number, b: number, c: number, d: number, center: number) {
  const low = Math.min(a, b, c, d, center)
  const high = Math.max(a, b, c, d, center)
  if (high < WATERLINE) return false
  const shore = low < WATERLINE
  const steep = high >= WATERLINE + 12 && high - low >= 8
  const curved = high >= WATERLINE + 4 && Math.abs(center - (a + b + c + d) * .25) >= 2.5
  return shore || steep || curved
}

const regionalBudget: Record<LodQuality, number> = { low: 400, standard: 645, high: 820, ultra: 1024, cinematic: 1280 }

function overviewStep(terrain: Terrain, quality: LodQuality) {
  const longest = Math.max(terrain.width, terrain.depth)
  let step: number = lodProfiles[quality].terrainStep
  if (longest <= LEGACY_ISLAND_WIDTH) return step
  while (longest / step > regionalBudget[quality] && step < SIZE) step *= 2
  return step
}

/** Refine steep or coastal tiles, sharing edge samples across both resolutions. */
export function terrainOverview(terrain: Terrain, palette: Uint8Array, quality: LodQuality = 'standard'): TerrainOverview {
  const { fullDetail } = lodProfiles[quality]
  const step = overviewStep(terrain, quality)
  // A final padded ocean tile keeps the grid regular when an axis has an odd number of chunks.
  const tiles = Math.ceil(terrain.width / (2 * step))
  const rowsOfTiles = Math.ceil(terrain.depth / (2 * step))
  const side = tiles * 2 + 1
  const rows = rowsOfTiles * 2 + 1
  const samples = side * rows
  const heights = new Int16Array(samples)
  const blocks = new Uint16Array(samples)
  const depth = new Uint8Array(samples)
  const offsetX = (index: number) => index % side * step + terrain.minX
  const offsetZ = (index: number) => Math.floor(index / side) * step + terrain.minZ
  for (let i = 0; i < samples; i++) {
    const [height, block] = terrain.sampleSurface(Math.min(offsetX(i), terrain.maxX), Math.min(offsetZ(i), terrain.maxZ))
    heights[i] = height
    blocks[i] = block
    depth[i] = Math.round(Math.min(OVERVIEW_WATER_DEPTH, Math.max(0, WATERLINE - height)) * (255 / OVERVIEW_WATER_DEPTH))
  }

  const subdivisions = quality === 'low' || quality === 'standard' ? 1 : 12
  const span = Math.max(1, Math.floor(overviewRegionSize(terrain.width, terrain.depth, subdivisions) / (step * 2)))
  const { positions, indices, vertices, regions } = terrainMesh({ side, rows, step, heights, offsetY: 1 }, {
    origin: [terrain.minX, terrain.minZ], floor: SUBMERGED_EDGE, span, refine: fullDetail ? () => true : needsDetail,
  })
  const colors = new Uint8Array(positions.length)
  const snowRetention = new Uint8Array(positions.length / 3)
  const leaves = faceTile(terrain.forestLeaves, 1) * 3

  const colorAt = (i: number, rgb: Uint8Array, offset: number) => {
    const x = offsetX(i), z = offsetZ(i), height = heights[i], block = blocks[i]
    const top = faceTile(block, 1) * 3
    const canopy = Math.min(.62, terrain.forestCoverage(x, z, height, block) * .74)
    const shade = .78 + noise(x / 11, z / 11, 270) * .15 + noise(x / 4, z / 4, 671) * .07
    for (let channel = 0; channel < 3; channel++) {
      rgb[offset + channel] = Math.round(shade *
        (palette[top + channel] * (1 - canopy) + palette[leaves + channel] * canopy * .78))
    }
  }
  for (let i = 0; i < samples; i++) {
    const index = vertices[i]
    if (index < 0) continue
    snowRetention[index] = blocks[i] !== Block.Water && blocks[i] !== Block.Lava && heights[i] >= WATERLINE ? 255 : 0
    colorAt(i, colors, index * 3)
  }

  const appearance = terrainAppearance(side, step, heights, (sample, albedo, offset) => {
    const index = vertices[sample]
    if (index < 0) colorAt(sample, albedo, offset)
    else for (let channel = 0; channel < 3; channel++) albedo[offset + channel] = colors[index * 3 + channel]
  }, rows)
  return { positions, normals: indexedNormals(positions, indices), snowRetention, colors,
    indices, regions, depth, side, rows, appearance, edges: overviewEdges(vertices, heights, side, step, rows) }
}
