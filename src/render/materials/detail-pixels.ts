import { addGrain } from 'slop3.js/materials/patterns'
import type { DetailResolution } from '../graphics-quality'

type Size = Exclude<DetailResolution, 0>
export interface DetailRequest { size: Size; tiles: number; families: Uint8Array }

/** Store three independent surface grains in RGB and the block-tile lookup in alpha. */
export function detailPixels({ size, tiles, families }: DetailRequest) {
  const pixels = new Uint8Array(size * size * 4).fill(128)
  for (let period = 16; period <= size / 2; period *= 2) {
    const gain = period === 16 ? 48 : 59
    addGrain(pixels, size, 0, period, period, 721 + period, gain)
    addGrain(pixels, size, 1, period, Math.max(2, period / 8), 153 + period, gain)
    addGrain(pixels, size, 2, period, period, 918 + period, gain)
  }
  for (let tile = 0; tile < families.length; tile++) {
    const index = ((tile % tiles) + Math.floor(tile / tiles) * size) * 4 + 3
    pixels[index] = families[tile]
  }
  return pixels
}
