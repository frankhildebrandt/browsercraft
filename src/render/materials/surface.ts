import { paintSurface, pixel as wrappedPixel, type Sampler, type Surface } from 'slop3.js/materials'
import { TILE_RESOLUTION } from '../../world/atlas-layout'

export { blend, type Surface } from 'slop3.js/materials'

export const pixel = (x: number, y: number) => wrappedPixel(x, y, TILE_RESOLUTION)
export const paint = (sample: Sampler) => paintSurface(sample, TILE_RESOLUTION)

/** Paints one atlas tile on demand, so a worker can skip the tiles of the others. */
export type Recipe = () => Surface
export type Recipes = Record<number, Recipe>

export const recipe = (sample: Sampler): Recipe => () => paint(sample)

export function paintAll(recipes: Recipes): Record<number, Surface> {
  return Object.fromEntries(Object.entries(recipes).map(([tile, paintTile]) => [tile, paintTile()]))
}
