import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, SRGBColorSpace } from 'three'
import { TILE_RESOLUTION } from '../world/atlas-layout'
import { textureQualities } from './graphics-quality'
import type { TextureQuality } from './graphics-quality'
import { atlasMipmaps } from './textures'

class AtlasChannel {
  readonly texture: CanvasTexture
  readonly levels: readonly HTMLCanvasElement[]

  constructor(image: HTMLCanvasElement, srgb: boolean) {
    this.levels = atlasMipmaps(image)
    this.texture = new CanvasTexture(image)
    if (srgb) this.texture.colorSpace = SRGBColorSpace
    this.texture.magFilter = LinearFilter
    this.texture.minFilter = LinearMipmapLinearFilter
    this.texture.anisotropy = 4
    this.texture.generateMipmaps = false
    this.texture.mipmaps = [...this.levels]
  }

  setBaseLevel(level: number) {
    const { texture } = this
    // WebGL texture storage is immutable. Recreate it while preserving material and uniform references.
    texture.dispose()
    texture.image = this.levels[level]
    texture.mipmaps = this.levels.slice(level)
    texture.needsUpdate = true
  }
}

/** Use smaller atlas images with the same normalized UVs in every material channel. */
export class BlockTextureAtlas {
  private readonly channels: readonly [AtlasChannel, AtlasChannel, AtlasChannel]
  private baseLevel = 0

  constructor(atlas: { image: HTMLCanvasElement; normal: HTMLCanvasElement; light: HTMLCanvasElement }) {
    this.channels = [
      new AtlasChannel(atlas.image, true), new AtlasChannel(atlas.normal, false),
      new AtlasChannel(atlas.light, true),
    ]
  }

  get color() { return this.channels[0].texture }
  get normal() { return this.channels[1].texture }
  get light() { return this.channels[2].texture }
  get resolution() { return TILE_RESOLUTION / 2 ** this.baseLevel }

  select(quality: TextureQuality, maxSize: number) {
    const { levels } = this.channels[0]
    const hardwareLevel = levels.findIndex(image => image.width <= maxSize && image.height <= maxSize)
    const level = Math.max(textureQualities[quality].mip, hardwareLevel < 0 ? levels.length - 1 : hardwareLevel)
    if (level === this.baseLevel) return false
    for (const channel of this.channels) channel.setBaseLevel(level)
    this.baseLevel = level
    return true
  }
}
