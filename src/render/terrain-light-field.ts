import { VoxelLightField } from 'slop3.js/lighting/voxel-field'
import { Color } from 'three'
import { lightEmissions, MAX_LIGHT_REACH } from '../blocks/catalog'
import { lightFieldSource, type FieldSource, type LightFieldSource } from './light-field-request'
import type { BlockReader, Vec3 } from '../world/grid'
import { lightPasses } from './light-paths'

/** Default edge length of the light field in blocks, the classic cave and room lighting. */
export const LIGHT_FIELD_SIDE = 64
export const TERRAIN_WIND_GAIN = Math.max(1, ...lightEmissions.map(light => light.windGain ?? 0))

/** Prepack each RGBA texel using the same native byte order as the volume's Uint32 view. */
const palettes = lightEmissions.map(({ color, reach, windGain = 0 }) => {
  const linear = new Color(color)
  const rgba = new Uint8Array((reach + 1) * 4)
  for (let level = 1; level <= reach; level++) {
    const strength = (level / MAX_LIGHT_REACH) ** 2.65 * 255
    rgba.set([linear.r * strength, linear.g * strength, linear.b * strength, windGain / TERRAIN_WIND_GAIN * 255]
      .map(Math.round), level * 4)
  }
  return new Uint32Array(rgba.buffer)
})

/** Attach the game's block rules and emission catalog to the shared light volume. */
export class TerrainLightField {
  private readonly volume: VoxelLightField

  constructor(readonly width = LIGHT_FIELD_SIDE, readonly height = LIGHT_FIELD_SIDE, pixels?: Uint8Array<ArrayBuffer>) {
    this.volume = new VoxelLightField(width, height, width, palettes, pixels)
  }

  get pixels() { return this.volume.pixels }
  set pixels(value: Uint8Array<ArrayBuffer>) { this.volume.pixels = value }

  contains(x: number, y: number, z: number) {
    return this.volume.contains(x, y, z)
  }

  rebuild(read: BlockReader, origin: Vec3, sources: readonly FieldSource[]) {
    this.rebuildPacked(read, origin, sources.map(lightFieldSource))
  }

  rebuildPacked(read: BlockReader, origin: Vec3, sources: readonly LightFieldSource[]) {
    this.volume.rebuild((x, y, z) => lightPasses(read(x, y, z)), origin, sources)
  }
}
