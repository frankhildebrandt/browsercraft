export const SIZE = 16
export const WIDTH = 256
export const HEIGHT = 96
export const MIN = -WIDTH / 2
export const MAX = MIN + WIDTH - 1
export const AREA = SIZE * SIZE
export const GENERATOR_VERSION = 3
export const COAST_GENERATOR_VERSION = 2
export const REGISTRY_VERSION = 1
export const UNKNOWN = -1

export type Vec3 = [number, number, number]
export type BlockReader = (x: number, y: number, z: number) => number

export const chunkOf = (value: number) => Math.floor(value / SIZE)
export const localOf = (value: number) => value - chunkOf(value) * SIZE
export const columnKey = (cx: number, cz: number) => `${cx},${cz}`
export const insideIsland = (x: number, z: number) => x >= MIN && x < MAX + 1 && z >= MIN && z < MAX + 1
export const inBounds = (x: number, y: number, z: number) => insideIsland(x, z) && y >= 0 && y < HEIGHT

export const columnIndex = (x: number, y: number, z: number) => x + z * SIZE + y * AREA
export const cellIndex = (x: number, y: number, z: number) =>
  x - MIN + WIDTH * (z - MIN + WIDTH * y)

export function cellCoordinates(index: number): Vec3 {
  return [index % WIDTH + MIN, Math.floor(index / (WIDTH * WIDTH)), Math.floor(index / WIDTH) % WIDTH + MIN]
}
