import { hashAt } from '../../world/noise'
import { TILE_RESOLUTION } from '../../world/tiles'

export type RGB = readonly [number, number, number]
export interface Sample {
  color: RGB
  height: number
  roughness: number
  alpha?: number
  emission?: number
}

export const wrap = (coordinate: number, period = TILE_RESOLUTION) => ((coordinate % period) + period) % period
export const clamp = (value: number) => Math.min(1, Math.max(0, value))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const fraction = (value: number) => value - Math.floor(value)

export function smooth(low: number, high: number, value: number) {
  const t = clamp((value - low) / (high - low))
  return t * t * (3 - 2 * t)
}

export function tint(a: RGB, b: RGB, value: number): RGB {
  const t = clamp(value)
  return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
}

export const shade = ([r, g, b]: RGB, amount: number): RGB => [r + amount, g + amount, b + amount]
export const hexColor = (color: string): RGB => [
  Number.parseInt(color.slice(1, 3), 16), Number.parseInt(color.slice(3, 5), 16), Number.parseInt(color.slice(5, 7), 16),
]

/** Sample a value-noise lattice with a constant period in tile coordinates. */
export function field(u: number, v: number, width: number, height: number, seed: number) {
  const x = Math.floor(u * width)
  const y = Math.floor(v * height)
  const sx = smooth(0, 1, fraction(u * width))
  const sy = smooth(0, 1, fraction(v * height))
  const x0 = wrap(x, width)
  const x1 = wrap(x + 1, width)
  const y0 = wrap(y, height)
  const y1 = wrap(y + 1, height)
  return mix(mix(hashAt(x0, y0, 0, seed), hashAt(x1, y0, 0, seed), sx),
    mix(hashAt(x0, y1, 0, seed), hashAt(x1, y1, 0, seed), sx), sy)
}

export function cells(u: number, v: number, count: number, seed: number) {
  const x = u * count
  const y = v * count
  let nearest = Infinity
  let second = Infinity
  let id = 0
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const cx = Math.floor(x) + dx
      const cy = Math.floor(y) + dy
      const ix = wrap(cx, count)
      const iy = wrap(cy, count)
      const ox = x - cx - mix(.15, .85, hashAt(ix, iy, 0, seed))
      const oy = y - cy - mix(.15, .85, hashAt(ix, iy, 1, seed))
      const distance = ox * ox + oy * oy
      if (distance < nearest) {
        second = nearest
        nearest = distance
        id = hashAt(ix, iy, 2, seed)
      } else if (distance < second) second = distance
    }
  }
  return { radius: Math.sqrt(nearest), boundary: Math.sqrt(second) - Math.sqrt(nearest), id }
}

export const noise = (u: number, v: number, period: number, seed: number) => field(u, v, period, period, seed)
