import { TILE_RESOLUTION } from '../../world/tiles'
import { mix, wrap } from './pattern'
import type { RGB, Sample } from './pattern'

const PIXELS = TILE_RESOLUTION ** 2

export interface Surface {
  colors: Uint8ClampedArray
  heights: Float32Array
  roughness: Uint8ClampedArray
  emission: Uint8ClampedArray
  emissionTint?: RGB
}

export const pixel = (x: number, y: number) => wrap(x) + wrap(y) * TILE_RESOLUTION

export function paint(sample: (u: number, v: number, index: number) => Sample): Surface {
  const colors = new Uint8ClampedArray(PIXELS * 4)
  const heights = new Float32Array(PIXELS)
  const roughness = new Uint8ClampedArray(PIXELS)
  const emission = new Uint8ClampedArray(PIXELS)
  for (let y = 0; y < TILE_RESOLUTION; y++) {
    for (let x = 0; x < TILE_RESOLUTION; x++) {
      const index = x + y * TILE_RESOLUTION
      const { color, height, roughness: matte, alpha = 1, emission: glow = 0 } =
        sample((x + .5) / TILE_RESOLUTION, (y + .5) / TILE_RESOLUTION, index)
      const offset = index * 4
      colors[offset] = color[0]
      colors[offset + 1] = color[1]
      colors[offset + 2] = color[2]
      colors[offset + 3] = alpha * 255
      heights[index] = height
      roughness[index] = matte * 255
      emission[index] = glow * 255
    }
  }
  return { colors, heights, roughness, emission }
}

export function blend(surface: Surface, index: number, color: RGB, height: number, coverage: number) {
  const offset = index * 4
  const alpha = surface.colors[offset + 3] / 255
  const nextAlpha = alpha * (1 - coverage) + coverage
  const strength = coverage / nextAlpha
  for (let channel = 0; channel < 3; channel++) {
    surface.colors[offset + channel] = mix(surface.colors[offset + channel], color[channel], strength)
  }
  surface.colors[offset + 3] = nextAlpha * 255
  surface.heights[index] = mix(surface.heights[index], height, strength)
}
