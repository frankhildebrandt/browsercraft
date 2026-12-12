import { Color } from 'three'
import { lightEmissions, MAX_LIGHT_REACH } from '../blocks/catalog'
import type { FieldSource } from './light-field-request'
import type { BlockReader, Vec3 } from '../world/grid'
import { lightPasses } from './light-paths'

/** Default edge length of the light field in blocks, the classic cave and room lighting. */
export const LIGHT_FIELD_SIDE = 64
const BLOCKED = 255
export const TERRAIN_WIND_GAIN = Math.max(1, ...lightEmissions.map(light => light.windGain ?? 0))
const windChannels = lightEmissions.map(({ windGain = 0 }) => Math.round(windGain / TERRAIN_WIND_GAIN * 255))
const palettes = lightEmissions.map(({ color, reach }) => {
  const linear = new Color(color)
  return Array.from({ length: reach + 1 }, (_, level) => {
    const strength = (level / MAX_LIGHT_REACH) ** 2.65 * 255
    return [linear.r * strength, linear.g * strength, linear.b * strength].map(Math.round)
  })
})
const paletteIndex = new Map(lightEmissions.map((light, index) => [light, index]))

/**
 * Spread local light through open cells of a `width` × `height` × `width` box, storing linear RGB and wind gain in
 * the texture.
 */
export class TerrainLightField {
  // The foreground only displays the texture while the worker builds it. Allocate propagation scratch on first use.
  private levels?: Uint8Array
  private colors?: Uint16Array
  private readonly queues = Array.from({ length: MAX_LIGHT_REACH + 1 }, () => [] as number[])
  private readonly plane: number

  constructor(readonly width = LIGHT_FIELD_SIDE, readonly height = LIGHT_FIELD_SIDE,
    public pixels = new Uint8Array(width * height * width * 4)) {
    this.plane = width * height
  }

  contains(x: number, y: number, z: number) {
    return x >= 0 && y >= 0 && z >= 0 && x < this.width && y < this.height && z < this.width
  }

  private indexOf(x: number, y: number, z: number) { return x + y * this.width + z * this.plane }

  rebuild(read: BlockReader, [ox, oy, oz]: Vec3, sources: readonly FieldSource[]) {
    this.pixels.fill(0)
    if (!sources.length) return
    const levels = this.levels ??= new Uint8Array(this.plane * this.width)
    const colors = this.colors ??= new Uint16Array(this.plane * this.width)
    levels.fill(0)
    for (const queue of this.queues) queue.length = 0

    const write = (x: number, y: number, z: number, level: number, tone: number) => {
      if (!this.contains(x, y, z)) return
      const index = this.indexOf(x, y, z)
      const old = levels[index]
      if (old > level || (old === level && colors[index] <= tone)) return
      if (old === 0 && !lightPasses(read(ox + x, oy + y, oz + z))) {
        levels[index] = BLOCKED
        return
      }
      levels[index] = level
      colors[index] = tone
      this.queues[level].push(index)
    }

    for (const { cell: [x, y, z], light } of sources) {
      const tone = paletteIndex.get(light)!
      const { reach } = light
      const lx = x - ox, ly = y - oy, lz = z - oz
      if (lightPasses(read(x, y, z))) write(lx, ly, lz, reach, tone)
      else {
        write(lx - 1, ly, lz, reach - 1, tone)
        write(lx + 1, ly, lz, reach - 1, tone)
        write(lx, ly - 1, lz, reach - 1, tone)
        write(lx, ly + 1, lz, reach - 1, tone)
        write(lx, ly, lz - 1, reach - 1, tone)
        write(lx, ly, lz + 1, reach - 1, tone)
      }
    }
    for (let level = MAX_LIGHT_REACH; level > 0; level--) {
      for (const index of this.queues[level]) {
        if (levels[index] !== level) continue
        const tone = colors[index]
        this.pixels.set(palettes[tone][level], index * 4)
        this.pixels[index * 4 + 3] = windChannels[tone]
        if (level === 1) continue
        const x = index % this.width, y = Math.floor(index / this.width) % this.height, z = Math.floor(index / this.plane)
        const next = level - 1
        write(x - 1, y, z, next, tone)
        write(x + 1, y, z, next, tone)
        write(x, y - 1, z, next, tone)
        write(x, y + 1, z, next, tone)
        write(x, y, z - 1, next, tone)
        write(x, y, z + 1, next, tone)
      }
    }
  }
}
