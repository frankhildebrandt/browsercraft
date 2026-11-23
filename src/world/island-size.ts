import { LARGE_ISLAND_GENERATOR_VERSION, LEGACY_ISLAND_WIDTH, MAX_ISLAND_WIDTH, REGIONAL_ISLANDS_VERSION, WIDTH } from './grid'
import { hashAt, seedHash } from './noise'
import { islandLayoutSeed } from './expedition-density'

const classicSizes = [
  [WIDTH, WIDTH], [512, 512], [768, 768], [1024, 1024], [1536, 1536], [LEGACY_ISLAND_WIDTH, LEGACY_ISLAND_WIDTH],
] as const

export const regionalSizes = [
  [1024, 2048], [2048, 1024], [2560, 1536], [2560, 2560], [3072, 2048], [3072, 3072], [4096, 2048], [3072, 4096],
  [4096, 4096], [5120, 3072], [5120, 5120], [6144, 4096], [6144, 6144], [7680, 4096], [6144, 7680], [7680, 7680],
  [9216, 5120], [8192, 9216], [MAX_ISLAND_WIDTH, 6144], [MAX_ISLAND_WIDTH, MAX_ISLAND_WIDTH],
] as const

export const islandSizes = [...classicSizes, ...regionalSizes] as const
export type IslandWidth = typeof islandSizes[number][number]
export interface IslandDimensions { width: IslandWidth; depth: IslandWidth }

export const validIslandWidth = (value: unknown): value is IslandWidth => islandSizes.some(([x, z]) => x === value || z === value)

export function validIslandSize(width: unknown, depth: unknown = width, generator = REGIONAL_ISLANDS_VERSION) {
  if (generator < LARGE_ISLAND_GENERATOR_VERSION) return width === WIDTH && depth === WIDTH
  const choices = generator < REGIONAL_ISLANDS_VERSION ? classicSizes : islandSizes
  return choices.some(([x, z]) => x === width && z === depth)
}

export function validSavedSize(width: unknown, depth: unknown, generator: number) {
  return width === undefined ? depth === undefined : validIslandSize(width, depth, generator)
}

/** Missing dimensions in older records resolve to the same square used at creation. */
export function islandDimensions(seed: string, generator: number, width?: IslandWidth, depth = width): IslandDimensions {
  if (generator < LARGE_ISLAND_GENERATOR_VERSION) return { width: WIDTH, depth: WIDTH }
  if (width !== undefined && depth !== undefined && validIslandSize(width, depth, generator)) return { width, depth }
  const hash = seedHash(islandLayoutSeed(seed, generator))
  const selected = classicSizes[1 + Math.floor(hashAt(0, 719, 0, hash) * (classicSizes.length - 1))]
  return { width: selected[0], depth: selected[1] }
}

/** Give newly discovered islands a chance to span an entire region. */
export function discoverIslandDimensions(seed: string, generator: number): IslandDimensions {
  const hash = seedHash(islandLayoutSeed(seed, generator))
  if (generator < REGIONAL_ISLANDS_VERSION || hashAt(0, 720, 0, hash) >= .25) return islandDimensions(seed, generator)
  const [width, depth] = regionalSizes[Math.floor(hashAt(0, 721, 0, hash) * regionalSizes.length)]
  return { width, depth }
}
