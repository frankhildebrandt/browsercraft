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
import { terrainNormals } from './terrain-normals'
import { SUBMERGED_EDGE, overviewEdges } from './overview-edges'
import type { OverviewEdges } from './overview-edges'
import { overviewRegionSize } from './overview-region'

export interface TerrainRegion {
  start: number
  end: number
  minX: number
  maxX: number
  minY: number
  maxY: number
  minZ: number
  maxZ: number
}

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

  const detail = new Uint8Array(tiles * rowsOfTiles)
  let visible = 0
  const cornerIndex = (x: number, z: number) => (z * side + x) * 2
  for (let z = 0; z < rowsOfTiles; z++) {
    for (let x = 0; x < tiles; x++) {
      const a = cornerIndex(x, z), c = a + 2 * side
      const high = Math.max(heights[a], heights[a + 1], heights[a + 2], heights[a + side], heights[a + side + 1],
        heights[a + side + 2], heights[c], heights[c + 1], heights[c + 2])
      if (high + 1 <= SUBMERGED_EDGE) continue
      visible++
      detail[z * tiles + x] = fullDetail || needsDetail(heights[a], heights[a + 2], heights[c], heights[c + 2], heights[a + side + 1]) ? 2 : 1
    }
  }

  const positions = new Float32Array(samples * 3)
  const colors = new Uint8Array(positions.length)
  const snowRetention = new Uint8Array(samples)
  const indices = new Uint32Array(visible * 24)
  const usedVertices = new Int32Array(samples).fill(-1)
  const leaves = faceTile(terrain.forestLeaves, 1) * 3
  let vertices = 0, used = 0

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
  const vertex = (i: number) => {
    if (usedVertices[i] !== -1) return usedVertices[i]
    const index = vertices++
    usedVertices[i] = index
    positions.set([offsetX(i), Math.max(SUBMERGED_EDGE, heights[i] + 1), offsetZ(i)], index * 3)
    snowRetention[index] = blocks[i] !== Block.Water && blocks[i] !== Block.Lava && heights[i] >= WATERLINE ? 255 : 0
    colorAt(i, colors, index * 3)
    return index
  }
  const triangle = (a: number, b: number, c: number) => {
    if (Math.max(heights[a], heights[b], heights[c]) + 1 <= SUBMERGED_EDGE) return
    indices[used++] = vertex(a)
    indices[used++] = vertex(b)
    indices[used++] = vertex(c)
  }

  const drawTile = (x: number, z: number) => {
    const tile = z * tiles + x
    if (!detail[tile]) return
    const a = cornerIndex(x, z), c = a + 2 * side
    const middle = a + side + 1
    const fine = detail[tile] === 2
    const left = fine || (x > 0 && detail[tile - 1] === 2)
    const bottom = fine || (z + 1 < rowsOfTiles && detail[tile + tiles] === 2)
    const right = fine || (x + 1 < tiles && detail[tile + 1] === 2)
    const top = fine || (z > 0 && detail[tile - tiles] === 2)
    if (left || bottom || right || top) {
      const edge = [a]
      if (left) edge.push(a + side)
      edge.push(c)
      if (bottom) edge.push(c + 1)
      edge.push(c + 2)
      if (right) edge.push(a + side + 2)
      edge.push(a + 2)
      if (top) edge.push(a + 1)
      for (let i = 0; i < edge.length; i++) triangle(middle, edge[i], edge[(i + 1) % edge.length])
    } else if (Math.abs(heights[a] + heights[c + 2] - heights[middle] * 2) <
               Math.abs(heights[a + 2] + heights[c] - heights[middle] * 2)) {
      triangle(a, c, c + 2)
      triangle(a, c + 2, a + 2)
    } else {
      triangle(a, c, a + 2)
      triangle(a + 2, c, c + 2)
    }
  }

  const regions: TerrainRegion[] = []
  const subdivisions = quality === 'low' || quality === 'standard' ? 1 : 12
  const span = Math.max(1, Math.floor(overviewRegionSize(terrain.width, terrain.depth, subdivisions) / (step * 2)))
  for (let top = 0; top < rowsOfTiles; top += span) {
    for (let left = 0; left < tiles; left += span) {
      const bottom = Math.min(top + span, rowsOfTiles), right = Math.min(left + span, tiles)
      const start = used
      for (let z = top; z < bottom; z++) for (let x = left; x < right; x++) drawTile(x, z)
      if (start === used) continue
      let minY = Infinity, maxY = -Infinity
      for (let i = start; i < used; i++) {
        const y = positions[indices[i] * 3 + 1]
        minY = Math.min(minY, y)
        maxY = Math.max(maxY, y)
      }
      regions.push({ start, end: used, minX: terrain.minX + left * step * 2, maxX: terrain.minX + right * step * 2,
        minY, maxY, minZ: terrain.minZ + top * step * 2, maxZ: terrain.minZ + bottom * step * 2 })
    }
  }
  const points = positions.slice(0, vertices * 3)
  const triangles = indices.slice(0, used)
  const appearance = terrainAppearance(side, step, heights, (sample, albedo, offset) => {
    const index = usedVertices[sample]
    if (index < 0) colorAt(sample, albedo, offset)
    else for (let channel = 0; channel < 3; channel++) albedo[offset + channel] = colors[index * 3 + channel]
  }, rows)
  return { positions: points, normals: terrainNormals(points, triangles), snowRetention: snowRetention.slice(0, vertices), colors: colors.slice(0, vertices * 3),
    indices: triangles, regions, depth, side, rows, appearance, edges: overviewEdges(usedVertices, heights, side, step, rows) }
}
