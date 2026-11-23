import { MIN_Y } from './grid'

export interface TerrainAppearance {
  side: number
  rows: number
  spacing: number
  albedo: Uint8Array<ArrayBuffer>
  elevation: Uint8Array<ArrayBuffer>
}

/** Store at most one color and one surface height per four blocks in each direction. */
export function terrainAppearance(side: number, step: number, heights: Int16Array,
  colorAt: (sample: number, colors: Uint8Array, offset: number) => void, rows = side): TerrainAppearance {
  const stride = Math.max(1, 4 / step)
  const size = (side - 1) / stride + 1
  const heightSamples = (rows - 1) / stride + 1
  const albedo = new Uint8Array(size * heightSamples * 4)
  const elevation = new Uint8Array(size * heightSamples * 2)
  for (let z = 0; z < heightSamples; z++) {
    for (let x = 0; x < size; x++) {
      const target = x + z * size
      const sample = (x + z * side) * stride
      const height = heights[sample] + 1 - MIN_Y
      colorAt(sample, albedo, target * 4)
      albedo[target * 4 + 3] = 255
      elevation[target * 2] = height & 255
      elevation[target * 2 + 1] = height >> 8
    }
  }
  return { side: size, rows: heightSamples, spacing: step * stride, albedo, elevation }
}
