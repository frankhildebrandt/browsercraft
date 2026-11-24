import { hashAt } from '../../world/noise'
import type { DetailResolution } from '../graphics-quality'

type Size = Exclude<DetailResolution, 0>
export interface DetailRequest { size: Size; tiles: number; families: Uint8Array }

/** Accumulate periodic noise octaves with finer features at each native resolution. */
function addGrain(output: Uint8Array, size: Size, channel: number, xCells: number, yCells: number,
  seed: number, gain: number) {
  const lattice = Float32Array.from({ length: xCells * yCells }, (_, index) =>
    hashAt(index % xCells, Math.floor(index / xCells), 0, seed) - .5)
  const interpolate = (a: number, b: number, t: number) => a + (b - a) * t
  const ramp = (t: number) => t * t * (3 - 2 * t)
  const xi = new Uint16Array(size), blends = new Float32Array(size)
  for (let x = 0; x < size; x++) {
    const p = (x + .5) * xCells / size
    xi[x] = Math.floor(p)
    blends[x] = ramp(p - xi[x])
  }
  for (let y = 0; y < size; y++) {
    const p = (y + .5) * yCells / size
    const row = Math.floor(p), mix = ramp(p - row)
    const top = row * xCells, bottom = ((row + 1) % yCells) * xCells
    for (let x = 0; x < size; x++) {
      const a = xi[x], b = (a + 1) % xCells
      const value = interpolate(interpolate(lattice[top + a], lattice[top + b], blends[x]),
        interpolate(lattice[bottom + a], lattice[bottom + b], blends[x]), mix)
      const target = (y * size + x) * 4 + channel
      output[target] = Math.max(0, Math.min(255, output[target] + Math.round(value * gain)))
    }
  }
}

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
