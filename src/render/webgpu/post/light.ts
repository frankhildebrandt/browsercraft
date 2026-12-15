import type { Node } from 'three/webgpu'
import { wgslFn } from 'three/tsl'
import { combineLightWgsl } from 'slop3.js/webgpu/bilateral-upsample'
import { surfaceLightWgsl } from 'slop3.js/webgpu/screen-light'
import { sunLensWgsl } from 'slop3.js/webgpu/sun-shafts'
import type { ResolvedEffects } from '../../graphics-effects'

/** Select the taps and active lighting terms once when constructing the post chain. */
export function localLight(fx: ResolvedEffects) {
  return wgslFn<Node[]>(surfaceLightWgsl({
    samples: { off: 8, medium: 8, high: 12, ultra: 16 }[fx.ambientOcclusion],
    occlusion: fx.ambientOcclusion !== 'off',
    bounce: fx.indirectLight === 'on' ? 'soft' : fx.indirectLight,
    contacts: fx.contactShadows === 'on',
  }))
}

export const combineLight = wgslFn<Node[]>(combineLightWgsl)

export function sunLens(fx: ResolvedEffects) {
  return wgslFn<Node[]>(sunLensWgsl({ shafts: fx.lightShafts === 'on', flare: fx.lensFlare === 'on' }))
}
