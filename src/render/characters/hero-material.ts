import { Color, MeshStandardMaterial } from 'three'
import type { Texture } from 'three'
import type { Appearance } from '../../characters/appearance'
import { baseClothingColors } from '../../characters/base-clothing'
import { dyes, folk, hairColors, skinColors } from '../../characters/catalog'

interface FigureTextures { shade: Texture; regions: Texture; detail: Texture }

/** Editor colors for the four tintable regions: skin, hair, tunic and trousers. */
export function heroColors({ features, gear, ...appearance }: Appearance) {
  const { shirt, trousers } = baseClothingColors(appearance)
  return [
    skinColors[features.skin][1], hairColors[features.hairColor][1],
    gear.chest.piece ? dyes[gear.chest.primary][1] : shirt, gear.leftLeg.piece ? dyes[gear.leftLeg.primary][1] : trousers,
  ] as const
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

const paintedTint = `
    vec3 paint = shade.rgb;
    vec3 gain = max(tint, vec3(0.001));
    vec3 shifted = paint * gain / (1.0 - paint + paint * gain);
    float strength = clamp(length(log2(gain)) * 0.4, 0.0, 1.0);
    vec3 target = weights.r * selectedColors[0] + weights.g * selectedColors[1]
                + weights.b * selectedColors[2] + weights.a * selectedColors[3];
    float light = dot(shifted, vec3(0.2126, 0.7152, 0.0722));
    vec3 toned = target * light / max(dot(target, vec3(0.2126, 0.7152, 0.0722)), 0.001);
    diffuseColor.rgb *= mix(shifted, toned, strength * 0.9);
`

export function heroMaterial({ shade, regions, detail }: FigureTextures, normal: boolean, painted: boolean, appearance: Appearance, stubble: boolean) {
  const normalMap = normal ? detail : null
  const material = new MeshStandardMaterial({ map: shade, roughness: .86, normalMap })
  const colors = heroColors(appearance)
  const garments = baseClothingColors(appearance)
  const selected = [colors[0], colors[1], garments.shirt, garments.trousers].map(hex => new Color(hex))
  const tints = painted ? heroPaintRatios(appearance) : colors.map(hex => new Color(hex))
  const beard = new Color(hairColors[appearance.features.beardColor][1])
  material.onBeforeCompile = shader => {
    shader.uniforms.regionMap = { value: regions }
    shader.uniforms.selectedColors = { value: selected }
    shader.uniforms.regionColors = { value: tints }
    shader.uniforms.beardColor = { value: beard }
    shader.uniforms.stubble = { value: stubble ? .75 : 0 }
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D regionMap;\nuniform vec3 regionColors[4];\nuniform vec3 selectedColors[4];\nuniform vec3 beardColor;\nuniform float stubble;')
      .replace('#include <map_fragment>', `
        vec4 shade = texture2D(map, vMapUv);
        vec4 region = texture2D(regionMap, vMapUv);
        // Alpha stores 1 - weight so that it never hides color data from a premultiplying image decoder.
        vec4 weights = vec4(region.rgb, 1.0 - region.a);
        vec3 tint = weights.r * regionColors[0] + weights.g * regionColors[1] + weights.b * regionColors[2] + weights.a * regionColors[3];
        tint += max(0.0, 1.0 - dot(weights, vec4(1.0)));
        tint = mix(tint, beardColor * 0.6, (1.0 - shade.a) * 2.0 * stubble);
        ${painted ? paintedTint : 'diffuseColor.rgb *= tint * shade.rgb * 2.0;'}
      `)
  }
  material.customProgramCacheKey = () => painted ? 'hero-painted' : 'hero-figure'
  return material
}
