import { paintSurface, pixel as wrappedPixel, type Sampler } from 'slop3.js/materials'
import { TILE_RESOLUTION } from '../../world/atlas-layout'

export { blend, type Surface } from 'slop3.js/materials'

export const pixel = (x: number, y: number) => wrappedPixel(x, y, TILE_RESOLUTION)
export const paint = (sample: Sampler) => paintSurface(sample, TILE_RESOLUTION)
