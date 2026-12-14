import { materialStrips, type Sampler } from 'slop3.js/materials'
import {
  bark, brick, brushedSteel, copper, granite, leather, linen, marble, moss, oak, sand, slate, snow, soil,
} from 'slop3.js/materials/presets'
import { HIRES_GRID, hiresGutter, hiresSide, hiresStride } from './hires-layout'
import { Hires, type HiresSlot } from './hires-slots'

const heartwood = oak()
const boards = oak({ seed: 501 })
const masonry = brick()

/** Follow the base grain and leave plank joints to the individual block designs. */
const materials: Record<HiresSlot, Sampler> = {
  [Hires.Granite]: granite({ dark: [75, 76, 78], light: [195, 191, 182] }),
  [Hires.Slate]: slate(),
  [Hires.Marble]: marble(),
  [Hires.Sand]: sand(),
  [Hires.Soil]: soil(),
  [Hires.Snow]: snow(),
  [Hires.Moss]: moss(),
  [Hires.Bark]: bark(),
  [Hires.Rings]: (u, v, i) => heartwood(Math.hypot(u - .47, v - .51), v, i),
  [Hires.Planks]: (u, v, i) => boards(v, u, i),
  [Hires.Brick]: (u, v, i) => masonry(u * .5, v * .5, i),
  [Hires.Steel]: brushedSteel(),
  [Hires.Copper]: copper(),
  [Hires.Linen]: linen(),
  [Hires.Leather]: leather(),
}

/** Pack luminance, tangent XY (+Y up) and roughness in place, keeping only one strip of source maps. */
function pack(pixels: Uint8Array, start: number, size: number, side: number, sample: Sampler) {
  let sum = 0
  for (const { y, rows, maps } of materialStrips(sample, { width: size, maps: ['color', 'normal', 'roughness'] }, 64)) {
    const { color, normal, roughness } = maps
    for (let row = 0; row < rows; row++) {
      let out = start + 4 * (y + row) * side
      for (let x = 0; x < size; x++, out += 4) {
        const i = (row * size + x) * 4
        const luminance = (54 * color[i] + 183 * color[i + 1] + 19 * color[i + 2] + 128) >> 8
        pixels[out] = luminance
        pixels[out + 1] = normal[i]
        pixels[out + 2] = normal[i + 1]
        pixels[out + 3] = roughness[i / 4]
        sum += luminance
      }
    }
  }
  return sum / (size * size)
}

/** Preserve the original block color on average and wrap the finished rows, including all four corners. */
function finish(pixels: Uint8Array, start: number, size: number, side: number, mean: number) {
  const gutter = hiresGutter(size)
  const gain = 128 / mean
  for (let y = 0; y < size; y++) {
    const row = start + y * side * 4
    const end = row + size * 4
    for (let i = row; i < end; i += 4) pixels[i] = Math.max(70, Math.min(192, Math.round(pixels[i] * gain)))
    pixels.copyWithin(row - gutter * 4, end - gutter * 4, end)
    pixels.copyWithin(end, row, row + gutter * 4)
  }
  for (let y = 0; y < gutter; y++) {
    const top = start - gutter * 4 + y * side * 4
    const bottom = top + (size - gutter) * side * 4
    pixels.copyWithin(top - gutter * side * 4, bottom, bottom + hiresStride(size) * 4)
    pixels.copyWithin(bottom + gutter * side * 4, top, top + hiresStride(size) * 4)
  }
}

export function hiresPixels(size: number, tiles: number, families: Uint8Array): Uint8Array<ArrayBuffer> {
  const side = hiresSide(size)
  const stride = hiresStride(size)
  const gutter = hiresGutter(size)
  if (tiles > stride || families.length !== tiles * tiles) throw new RangeError('Invalid HiRes tile lookup.')
  const pixels = new Uint8Array(side * side * 4)
  for (let i = 0; i < families.length; i++) pixels[(Math.floor(i / tiles) * side + i % tiles) * 4 + 3] = families[i]
  for (const slot of Object.values(Hires)) {
    const x = (slot % HIRES_GRID) * stride + gutter
    const y = Math.floor(slot / HIRES_GRID) * stride + gutter
    const start = (y * side + x) * 4
    const mean = pack(pixels, start, size, side, materials[slot])
    finish(pixels, start, size, side, mean)
  }
  return pixels
}
