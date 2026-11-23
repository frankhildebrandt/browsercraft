export const SIZE = 16
export const WIDTH = 256
export const MAX_ISLAND_WIDTH = 2048
export const HEIGHT = 1024
export const MIN_Y = -300
export const SURFACE_HEIGHT = 160
export const MIN = -WIDTH / 2
export const MAX = MIN + WIDTH - 1
export const AREA = SIZE * SIZE
export const BIOME_GENERATOR_VERSION = 6
export const GEOLOGY_GENERATOR_VERSION = 8
export const LARGE_ISLAND_GENERATOR_VERSION = 9
export const SHAPED_ISLAND_GENERATOR_VERSION = 10
export const GENERATOR_VERSION = 13
export const REGISTRY_VERSION = 1
export const MIN_VIEW_DISTANCE = 2
export const MAX_VIEW_DISTANCE = 16
export const UNKNOWN = -1

export const validSavedGenerator = (version: unknown): version is number =>
  typeof version === 'number' && Number.isInteger(version) && version >= 1 && version <= GENERATOR_VERSION

export type Vec3 = [number, number, number]
export const sameCell = (a: Vec3, b: Vec3) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2]
export type BlockReader = (x: number, y: number, z: number) => number

export const chunkOf = (value: number) => Math.floor(value / SIZE)
export const localOf = (value: number) => value - chunkOf(value) * SIZE
export const columnKey = (cx: number, cz: number) => `${cx},${cz}`
export function insideIsland(x: number, z: number, width: number = WIDTH) {
  const radius = width / 2
  return x >= -radius && x < radius && z >= -radius && z < radius
}
export const inBounds = (x: number, y: number, z: number, width: number = WIDTH) =>
  insideIsland(x, z, width) && y >= MIN_Y && y < HEIGHT

export const columnIndex = (x: number, y: number, z: number) => x + z * SIZE + y * AREA
export const OUTER_CELL_START = HEIGHT * WIDTH ** 2
const OUTER_RADIUS = MAX_ISLAND_WIDTH / 2
const OUTER_PLANE = MAX_ISLAND_WIDTH ** 2

/** Keep all legacy addresses and give outer cells a separate, size-independent address range. */
export function cellIndex(x: number, y: number, z: number) {
  if (insideIsland(x, z)) return x - MIN + WIDTH * (z - MIN + WIDTH * y)
  return OUTER_CELL_START + (x + OUTER_RADIUS) +
    MAX_ISLAND_WIDTH * (z + OUTER_RADIUS + MAX_ISLAND_WIDTH * (y - MIN_Y))
}

export function cellCoordinates(index: number): Vec3 {
  if (index >= OUTER_CELL_START) {
    const offset = index - OUTER_CELL_START
    const layer = offset % OUTER_PLANE
    return [layer % MAX_ISLAND_WIDTH - OUTER_RADIUS, MIN_Y + Math.floor(offset / OUTER_PLANE),
      Math.floor(layer / MAX_ISLAND_WIDTH) - OUTER_RADIUS]
  }
  const y = Math.floor(index / WIDTH ** 2)
  const layer = index - y * WIDTH ** 2
  return [layer % WIDTH + MIN, y, Math.floor(layer / WIDTH) + MIN]
}

const cellHeight = (index: number) => index < OUTER_CELL_START ? Math.floor(index / WIDTH ** 2) :
  MIN_Y + Math.floor((index - OUTER_CELL_START) / OUTER_PLANE)
export const compareCells = (a: number, b: number) => cellHeight(a) - cellHeight(b) || a - b

export function validCellIndex(index: unknown, width: number = MAX_ISLAND_WIDTH): index is number {
  if (typeof index !== 'number' || !Number.isSafeInteger(index)) return false
  const [x, y, z] = cellCoordinates(index)
  return y > MIN_Y && inBounds(x, y, z, width) && cellIndex(x, y, z) === index
}

export function columnCoordinates(index: number): Vec3 {
  const y = Math.floor(index / AREA)
  const layer = index - y * AREA
  return [layer % SIZE, y, Math.floor(layer / SIZE)]
}
