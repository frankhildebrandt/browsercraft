import { Color, DataTexture, RGBAFormat } from 'three'
import { alpineRockColors, alpineSnowyRockColor } from '../world/alpine-rock-colors'
import type { IslandBiome } from '../world/biomes'
import { Block } from '../world/block-ids'
import { ATLAS_TILES, faceTile } from '../world/tiles'
import type { Material } from 'three'

const luma = [.2126, .7152, .0722] as const

export const alpineRockShader = /* glsl */ `
  uniform bool alpineRockActive;
  uniform sampler2D alpineRockLookup;

  vec3 alpineRockColor(vec3 color, vec2 cell) {
    if (!alpineRockActive) return color;
    vec4 grade = texture2D(alpineRockLookup, (cell + 0.5) / ${ATLAS_TILES}.0);
    if (grade.a <= 0.0) return color;
    float grain = dot(color, vec3(${luma.join(', ')})) / grade.a;
    return grade.rgb * mix(1.0, clamp(grain, 0.0, 4.5), 0.82);
  }
`

/** Share the same linear albedo between block textures and the distant surface meshes. */
export class AlpineRockPalette {
  private readonly muted: Uint8Array
  readonly uniforms

  constructor(private readonly original: Uint8Array) {
    this.muted = original.slice()
    const pixels = new Uint8Array(ATLAS_TILES ** 2 * 4)
    const color = new Color()
    const gradeTile = (tile: number, hex: number) => {
      color.setHex(hex)
      const offset = tile * 3
      this.muted.set([color.r, color.g, color.b].map(channel => Math.round(channel * 255)), offset)
      const average = luma.reduce((total, weight, index) => total + original[offset + index] * weight, 0)
      pixels.set(this.muted.subarray(offset, offset + 3), tile * 4)
      pixels[tile * 4 + 3] = Math.max(1, Math.round(average))
    }
    for (const [block, hex] of alpineRockColors) {
      for (const tile of new Set([faceTile(block, -1), faceTile(block, 0), faceTile(block, 1)])) gradeTile(tile, hex)
    }
    gradeTile(faceTile(Block.SnowyGranite, 0), alpineSnowyRockColor)
    const lookup = new DataTexture(pixels, ATLAS_TILES, ATLAS_TILES, RGBAFormat)
    lookup.needsUpdate = true
    this.uniforms = { alpineRockActive: { value: false }, alpineRockLookup: { value: lookup } }
  }

  forBiome(biome?: IslandBiome) { return biome === 'alpen' ? this.muted : this.original }

  apply(material: Material) {
    const previous = material.onBeforeCompile
    material.onBeforeCompile = (shader, renderer) => {
      previous.call(material, shader, renderer)
      Object.assign(shader.uniforms, this.uniforms)
      shader.fragmentShader = alpineRockShader + shader.fragmentShader.replace('#include <map_fragment>', `
        #include <map_fragment>
        #ifdef USE_MAP
          vec2 rockTile = floor(vec2(vMapUv.x, 1.0 - vMapUv.y) * ${ATLAS_TILES}.0);
          diffuseColor.rgb = alpineRockColor(diffuseColor.rgb, rockTile);
        #endif
      `)
    }
  }
}
