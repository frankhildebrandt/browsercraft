import { ACESFilmicToneMapping, AgXToneMapping, NeutralToneMapping, SRGBColorSpace } from 'three/webgpu'
import type { Node, TextureNode } from 'three/webgpu'
import { float, mix, toneMapping, uv, vec2, vec3, vec4, wgslFn, workingToColorSpace } from 'three/tsl'
import { whiteBalanceWgsl, nightVisionWgsl, displayGradeWgsl } from 'slop3.js/webgpu/color-balance'
import { analogFilmWgsl, tealOrangeWgsl, bleachBypassWgsl, nordicFilmWgsl } from 'slop3.js/webgpu/film-stock'
import { filmGrainWgsl } from 'slop3.js/webgpu/film-grain'
import { lensShiftWgsl, vignetteWgsl } from 'slop3.js/webgpu/radial-lens'
import { sharpenWgsl } from 'slop3.js/webgpu/sharpen'
import type { GraphicsSettings } from '../../graphics-quality'
import type { ResolvedEffects } from '../../graphics-effects'

export const curves = { filmic: ACESFilmicToneMapping, natural: AgXToneMapping, neutral: NeutralToneMapping } as const
const stocks = {
  analog: wgslFn<Node[]>(analogFilmWgsl),
  tealOrange: wgslFn<Node[]>(tealOrangeWgsl),
  bleach: wgslFn<Node[]>(bleachBypassWgsl),
  nordic: wgslFn<Node[]>(nordicFilmWgsl),
}
const shiftAt = wgslFn<Node[]>(lensShiftWgsl)
const vignette = wgslFn<Node[]>(vignetteWgsl)
const whiteBalance = wgslFn<Node[]>(whiteBalanceWgsl)
const nightVision = wgslFn<Node[]>(nightVisionWgsl)
const displayGrade = wgslFn<Node[]>(displayGradeWgsl)
const sharpen = wgslFn<Node[]>(sharpenWgsl)
const grain = wgslFn<Node[]>(filmGrainWgsl)

/** Composite the sharp equipment layer, then perform exposure, white balance, tone mapping and display grading. */
export function grade(scene: TextureNode, equipment: TextureNode | undefined, s: GraphicsSettings, fx: ResolvedEffects,
  aspect: number, exposure: Node<'float'>) {
  const sample = (at: Node<'vec2'>) => {
    const world = scene.sample(at).rgb
    if (!equipment) return world
    const hand = equipment.sample(at)
    return mix(world, hand.rgb, hand.a)
  }
  const shift = vec2(shiftAt(uv(), float(.012)))
  const rgb = fx.chromaticAberration === 'on'
    ? vec3(sample(uv().add(shift)).r, sample(uv()).g, sample(uv().sub(shift)).b) : sample(uv())
  let color = rgb.mul(exposure).mul(2 ** s.exposure)
  if (s.whiteBalance) color = vec3(whiteBalance(color, float(s.whiteBalance)))
  if (fx.nightVision === 'on') color = vec3(nightVision(color))
  const mapped = toneMapping(curves[s.imageLook], 1, vec4(color, 1))
  const display = vec4(workingToColorSpace(mapped, SRGBColorSpace)).rgb
  const look = fx.filmLook === 'off' ? display : vec3(stocks[fx.filmLook](display))
  const contrast = vec3(displayGrade(look, float(s.saturation), float(s.contrast)))
  return fx.vignette === 'off' ? contrast : contrast.mul(float(vignette(uv(), float(aspect), float(.55))))
}

/** Contrast adaptive sharpening avoids ringing by damping the lobe around bright or dark edges. */
export function present(image: TextureNode, fx: ResolvedEffects, time: Node<'float'>, width: number, height: number) {
  let color = image.rgb
  if (fx.sharpening !== 'off') {
    const x = vec2(1 / width, 0), y = vec2(0, 1 / height)
    const n = image.sample(uv().add(y)).rgb, s = image.sample(uv().sub(y)).rgb
    const e = image.sample(uv().add(x)).rgb, w = image.sample(uv().sub(x)).rgb
    color = vec3(sharpen(color, n, s, e, w, float(fx.sharpening === 'strong' ? 5.3 : 6.65)))
  }
  return vec3(grain(color, uv().mul(vec2(width, height)), time, float(fx.filmGrain === 'on' ? .045 : 1 / 255)))
}
