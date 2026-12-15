import { recolorGlsl } from 'slop3.js/webgl/color-remap'
import { Color, MeshStandardMaterial } from 'three'
import type { MeshStandardMaterialParameters, Texture } from 'three'
import type { Appearance } from '../../characters/appearance'
import { baseClothingColors } from '../../characters/base-clothing'
import { folk, hairColors, skinColors } from '../../characters/catalog'
import type { FacePaint } from './hero-face-paint'

interface FigureTextures { shade: Texture; regions: Texture; detail: Texture }

type HeroPaint = { regions: Texture; tints: Color[] } & ({ selected: Color[] } | { stubble: number })

/** Keep the editor's linear colours and region mask available to both rendering backends. */
export class PaintedHeroMaterial extends MeshStandardMaterial {
  face?: FacePaint

  constructor(parameters: MeshStandardMaterialParameters, readonly paint: HeroPaint) {
    super(parameters)
  }
}

/** Editor colors for the four tintable regions: skin, hair, tunic and trousers. */
export function heroColors(appearance: Appearance) {
  const { features } = appearance
  const { shirt, trousers } = baseClothingColors(appearance)
  return [skinColors[features.skin][1], hairColors[features.hairColor][1], shirt, trousers] as const
}

/** Linear editor-to-paint ratios for fur, mane, sash and skirt. */
export function heroPaintRatios(appearance: Appearance) {
  const { features } = appearance
  const origin = folk[features.folk]
  const base = baseClothingColors({ baseClothing: { shirt: 0, trousers: 0 } })
  const selected = baseClothingColors(appearance)
  const swatches = [
    [skinColors[features.skin][1], skinColors[origin.skin][1]],
    [hairColors[features.hairColor][1], hairColors[origin.hair][1]],
    [selected.shirt, base.shirt], [selected.trousers, base.trousers],
  ]
  return swatches.map(([value, reference]) => {
    const color = new Color(value)
    const neutral = new Color(reference)
    return new Color(color.r / neutral.r, color.g / neutral.g, color.b / neutral.b)
  })
}

export function heroMaterial({ shade, regions, detail }: FigureTextures, appearance: Appearance) {
  const colors = heroColors(appearance)
  const selected = colors.map(hex => new Color(hex))
  const tints = heroPaintRatios(appearance)
  const material = new PaintedHeroMaterial({ map: shade, roughness: .86, normalMap: detail }, { regions, selected, tints })
  material.onBeforeCompile = shader => {
    shader.uniforms.regionMap = { value: regions }
    shader.uniforms.selectedColors = { value: selected }
    shader.uniforms.regionColors = { value: tints }
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        ${recolorGlsl}
        uniform sampler2D regionMap;
        uniform vec3 regionColors[4];
        uniform vec3 selectedColors[4];`)
      .replace('#include <map_fragment>', `
        vec4 shade = texture2D(map, vMapUv);
        vec4 region = texture2D(regionMap, vMapUv);
        // Alpha stores 1 - weight so that it never hides color data from a premultiplying image decoder.
        vec4 weights = vec4(region.rgb, 1.0 - region.a);
        vec3 tint = weights.r * regionColors[0] + weights.g * regionColors[1] + weights.b * regionColors[2] + weights.a * regionColors[3];
        tint += max(0.0, 1.0 - dot(weights, vec4(1.0)));
        vec3 target = weights.r * selectedColors[0] + weights.g * selectedColors[1]
                    + weights.b * selectedColors[2] + weights.a * selectedColors[3];
        diffuseColor.rgb *= s3Recolor(shade.rgb, tint, target);
      `)
  }
  material.customProgramCacheKey = () => 'hero-painted'
  return material
}
