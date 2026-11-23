import { LARGE_ISLAND_GENERATOR_VERSION, MAX_ISLAND_WIDTH, WIDTH } from './grid'
import { hashAt, seedHash } from './noise'

export const islandSizes = [
  [WIDTH, 'Kompakt'], [512, 'Klein'], [768, 'Mittel'],
  [1024, 'Groß'], [1536, 'Sehr groß'], [MAX_ISLAND_WIDTH, 'Riesig'],
] as const
export type IslandWidth = typeof islandSizes[number][0]

export const validIslandWidth = (value: unknown): value is IslandWidth => islandSizes.some(([width]) => width === value)

export function islandWidth(seed: string, generator: number, width?: IslandWidth): IslandWidth {
  if (generator < LARGE_ISLAND_GENERATOR_VERSION) return WIDTH
  if (width !== undefined) return width
  const index = 1 + Math.floor(hashAt(0, 719, 0, seedHash(seed)) * (islandSizes.length - 1))
  return islandSizes[index][0]
}

export const validSavedWidth = (value: unknown, generator: number) =>
  value === undefined || (validIslandWidth(value) && (generator >= LARGE_ISLAND_GENERATOR_VERSION || value === WIDTH))
