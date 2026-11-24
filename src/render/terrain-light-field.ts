import { Color } from 'three'
import { lightEmissions, MAX_LIGHT_REACH } from '../blocks/catalog'
import type { FireSource } from '../game/fire'
import type { BlockReader, Vec3 } from '../world/grid'
import { lightPasses } from './light-paths'

export const LIGHT_FIELD_SIDE = 64
const SIDE = LIGHT_FIELD_SIDE
const PLANE = SIDE * SIDE
const CELLS = SIDE * PLANE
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
const indexOf = (x: number, y: number, z: number) => x + y * SIDE + z * PLANE
export const withinLightField = (x: number, y: number, z: number) =>
  x >= 0 && y >= 0 && z >= 0 && x < SIDE && y < SIDE && z < SIDE

/** Spread local light through open cells, storing linear RGB and wind gain in the texture. */
export class TerrainLightField {
  readonly pixels = new Uint8Array(CELLS * 4)
  private readonly levels = new Uint8Array(CELLS)
  private readonly colors = new Uint16Array(CELLS)
  private readonly queues = Array.from({ length: MAX_LIGHT_REACH + 1 }, () => [] as number[])

  rebuild(read: BlockReader, [ox, oy, oz]: Vec3, sources: readonly FireSource[]) {
    this.pixels.fill(0)
    if (!sources.length) return
    this.levels.fill(0)
    for (const queue of this.queues) queue.length = 0

    const write = (x: number, y: number, z: number, level: number, tone: number) => {
      if (!withinLightField(x, y, z)) return
      const index = indexOf(x, y, z)
      const old = this.levels[index]
      if (old > level || (old === level && this.colors[index] <= tone)) return
      if (old === 0 && !lightPasses(read(ox + x, oy + y, oz + z))) {
        this.levels[index] = BLOCKED
        return
      }
      this.levels[index] = level
      this.colors[index] = tone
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
        if (this.levels[index] !== level) continue
        const tone = this.colors[index]
        this.pixels.set(palettes[tone][level], index * 4)
        this.pixels[index * 4 + 3] = windChannels[tone]
        if (level === 1) continue
        const x = index % SIDE, y = Math.floor(index / SIDE) % SIDE, z = Math.floor(index / PLANE)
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
