import { blocks } from '../blocks/catalog'
import { alpineRockColors } from './alpine-rock-colors'
import { Block } from './block-ids'
import { cellCoordinates, islandMin } from './grid'
import { WATERLINE } from './ocean'
import type { Terrain } from './terrain'

export interface IslandMapData {
  side: number
  rows: number
  pixels: Uint8ClampedArray<ArrayBuffer>
  heights: Int16Array<ArrayBuffer>
}

const MAP_RESOLUTION = 512
const shore = [71, 155, 157]
const deepSea = [19, 54, 76]
const lake = [55, 135, 181]
const limit = (value: number) => Math.max(0, Math.min(1, value))

const rgb = (color: number) => [color >> 16 & 255, color >> 8 & 255, color & 255]
const palette = blocks.map(block => rgb(Number.parseInt(block.color.slice(1), 16)))
const alpinePalette = palette.slice()
for (const [id, color] of alpineRockColors) alpinePalette[id] = rgb(color)

/** Sample a north-up chart at a bounded resolution, without generating chunk voxels. */
export function islandMapData(terrain: Terrain): IslandMapData {
  const scale = Math.min(1, MAP_RESOLUTION / Math.max(terrain.width, terrain.depth))
  const side = Math.round(scale * terrain.width), rows = Math.round(scale * terrain.depth)
  const stepX = terrain.width / side, stepZ = terrain.depth / rows
  const xAt = (pixel: number) => Math.floor((pixel + .5) * stepX + terrain.minX)
  const zAt = (pixel: number) => Math.floor((pixel + .5) * stepZ + terrain.minZ)
  const heights = new Int16Array(side * rows)
  const surface = new Uint16Array(heights.length)
  const pixels = new Uint8ClampedArray(heights.length * 4)
  const canopy = palette[terrain.forestLeaves]
  const groundPalette = terrain.biome === 'alpen' ? alpinePalette : palette

  for (let row = 0; row < rows; row++) for (let column = 0; column < side; column++) {
    const index = row * side + column
    const [height, id] = terrain.sampleSurface(xAt(column), zAt(row))
    heights[index] = height
    surface[index] = id
  }

  for (let row = 0; row < rows; row++) for (let column = 0; column < side; column++) {
    const index = row * side + column
    const ground = heights[index], id = surface[index]
    const isLake = id === Block.Water && ground > WATERLINE
    const isSea = ground < WATERLINE
    const color = isLake ? lake : isSea ? deepSea : groundPalette[id]
    const depth = isSea ? limit((WATERLINE - ground) / 45) : 1
    const trees = isSea || isLake ? 0 : .7 * terrain.forestCoverage(xAt(column), zAt(row), ground, id)
    const west = heights[row * side + Math.max(0, column - 1)]
    const east = heights[row * side + Math.min(side - 1, column + 1)]
    const north = heights[Math.max(0, row - 1) * side + column]
    const south = heights[Math.min(rows - 1, row + 1) * side + column]
    const light = isSea || isLake ? 1 : .73 + .45 * limit(.52 + ((west - east) / stepX + (north - south) / stepZ) / 9)
    const pixel = index * 4
    for (let channel = 0; channel < 3; channel++) {
      pixels[pixel + channel] = (isSea ? shore[channel] * (1 - depth) + color[channel] * depth
        : color[channel] * (1 - trees) + canopy[channel] * trees) * light
    }
    pixels[pixel + 3] = 255
  }
  return { side, rows, pixels, heights }
}

/** Paint only the highest known above-ground construction at each map pixel. */
export function islandMapWithBuildings(map: IslandMapData, width: number, cells: Iterable<[number, number]>, depth = width) {
  const { side, rows, heights } = map
  const top = heights.slice()
  const pixels = map.pixels.slice()
  const minX = islandMin(width), minZ = islandMin(depth)
  for (const [index, id] of new Map(cells)) {
    if (!blocks[id]?.solid) continue
    const [x, y, z] = cellCoordinates(index)
    const col = Math.floor((x - minX) * side / width), row = Math.floor((z - minZ) * rows / depth)
    if (col < 0 || col >= side || row < 0 || row >= rows) continue
    const sample = row * side + col
    if (y <= Math.max(WATERLINE, top[sample])) continue
    top[sample] = y
    const pixel = sample * 4
    for (let channel = 0; channel < 3; channel++) pixels[pixel + channel] = palette[id][channel] * .8 + 36
    pixels[pixel + 3] = 255
  }
  return pixels
}
