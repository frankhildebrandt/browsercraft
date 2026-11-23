import { noise } from './noise'
import { lodProfiles } from './lod-quality'
import type { LodQuality } from './lod-quality'
import type { ForestBatch } from './forest-overview'
import { WATERLINE } from './ocean'
import type { Terrain } from './terrain'
import { faceTile } from './tiles'
import { terrainNormals } from './terrain-normals'

export interface TerrainOverview {
  positions: Float32Array<ArrayBuffer>
  normals: Float32Array<ArrayBuffer>
  colors: Uint8Array<ArrayBuffer>
  indices: Uint32Array<ArrayBuffer>
  depth: Uint8Array<ArrayBuffer>
  side: number
}

export type IslandOverview = TerrainOverview & { forest: ForestBatch[] }

const SUBMERGED_EDGE = WATERLINE - 5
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

/** Refine steep or coastal tiles, sharing edge samples across both resolutions. */
export function terrainOverview(terrain: Terrain, palette: Uint8Array, quality: LodQuality = 'standard'): TerrainOverview {
  const { terrainStep: step, fullDetail } = lodProfiles[quality]
  const half = terrain.width / 2
  const side = terrain.width / step + 1
  const samples = side ** 2
  const heights = new Int16Array(samples)
  const blocks = new Uint16Array(samples)
  const depth = new Uint8Array(samples)
  const offsetX = (index: number) => index % side * step - half
  const offsetZ = (index: number) => Math.floor(index / side) * step - half
  for (let i = 0; i < samples; i++) {
    const [height, block] = terrain.sampleSurface(Math.min(offsetX(i), half - 1), Math.min(offsetZ(i), half - 1))
    heights[i] = height
    blocks[i] = block
    depth[i] = Math.round(Math.min(OVERVIEW_WATER_DEPTH, Math.max(0, WATERLINE - height)) * (255 / OVERVIEW_WATER_DEPTH))
  }

  const tiles = (side - 1) / 2
  const detail = new Uint8Array(tiles ** 2)
  let visible = 0
  const cornerIndex = (x: number, z: number) => (z * side + x) * 2
  for (let z = 0; z < tiles; z++) {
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
  const indices = new Uint32Array(visible * 24)
  const usedVertices = new Int32Array(samples).fill(-1)
  const leaves = faceTile(terrain.forestLeaves, 1) * 3
  let vertices = 0, used = 0

  const vertex = (i: number) => {
    if (usedVertices[i] !== -1) return usedVertices[i]
    const x = offsetX(i), z = offsetZ(i), height = heights[i], block = blocks[i]
    const index = vertices++
    usedVertices[i] = index
    positions.set([x, Math.max(SUBMERGED_EDGE, height + 1), z], index * 3)
    const top = faceTile(block, 1) * 3
    const canopy = Math.min(.62, terrain.forestCoverage(x, z, height, block) * .74)
    const shade = .78 + noise(x / 11, z / 11, 270) * .15 + noise(x / 4, z / 4, 671) * .07
    for (let channel = 0; channel < 3; channel++) {
      colors[index * 3 + channel] = Math.round(shade *
        (palette[top + channel] * (1 - canopy) + palette[leaves + channel] * canopy * .78))
    }
    return index
  }
  const triangle = (a: number, b: number, c: number) => {
    if (Math.max(heights[a], heights[b], heights[c]) + 1 <= SUBMERGED_EDGE) return
    indices[used++] = vertex(a)
    indices[used++] = vertex(b)
    indices[used++] = vertex(c)
  }

  for (let z = 0; z < tiles; z++) {
    for (let x = 0; x < tiles; x++) {
      const tile = z * tiles + x
      if (!detail[tile]) continue
      const a = cornerIndex(x, z), c = a + 2 * side
      const middle = a + side + 1
      const fine = detail[tile] === 2
      const left = fine || (x > 0 && detail[tile - 1] === 2)
      const bottom = fine || (z + 1 < tiles && detail[tile + tiles] === 2)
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
  }
  const points = positions.slice(0, vertices * 3)
  const triangles = indices.slice(0, used)
  return { positions: points, normals: terrainNormals(points, triangles), colors: colors.slice(0, vertices * 3),
    indices: triangles, depth, side }
}
