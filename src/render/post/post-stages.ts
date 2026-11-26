import { antialiasingAuto, resolveEffects } from '../graphics-effects'
import type { GraphicsSettings } from '../graphics-quality'

export type PostStage = 'occlusion' | 'shading' | 'indirect' | 'volumetric' | 'shafts' | 'temporal' | 'heat' | 'motion'
  | 'focus' | 'bloom' | 'flare' | 'exposure' | 'grade' | 'lens' | 'edges' | 'present'

/**
 * Order the post passes for the chosen settings: occlusion and contact shadows darken the lit scene, bounced light
 * and scattering brighten it, temporal antialiasing settles their noise, the air shimmers, then camera and lens blur,
 * bloom and flare it, the eye adapts, the image is graded, and drops or frost on the lens refract the result.
 */
export function planStages(settings: GraphicsSettings): PostStage[] {
  const effects = resolveEffects(settings)
  const antialiasing = antialiasingAuto(settings)
  const occlusion = effects.ambientOcclusion !== 'off'
  const steps: [PostStage, boolean][] = [
    ['occlusion', occlusion],
    ['shading', occlusion || effects.contactShadows === 'on'],
    ['indirect', effects.indirectLight !== 'off'],
    ['volumetric', effects.volumetricLight !== 'off'],
    ['shafts', effects.lightShafts === 'on'],
    ['temporal', antialiasing === 'taa'],
    ['heat', effects.heatHaze === 'on'],
    ['motion', effects.motionBlur !== 'off'],
    ['focus', effects.depthOfField !== 'off'],
    ['bloom', effects.bloom !== 'off'],
    ['flare', effects.lensFlare === 'on'],
    ['exposure', effects.autoExposure === 'on'],
    ['grade', true],
    ['lens', effects.lensWeather === 'on'],
    ['edges', antialiasing === 'fxaa' || antialiasing === 'smaa'],
    ['present', true],
  ]
  return steps.filter(([, active]) => active).map(([stage]) => stage)
}

/** Multisample count of the HDR scene target, limited by what the GPU supports. */
export function msaaSamples(settings: GraphicsSettings, maxSamples: number) {
  const antialiasing = antialiasingAuto(settings)
  return antialiasing === 'msaa8' ? Math.min(8, maxSamples) : antialiasing === 'msaa4' ? Math.min(4, maxSamples) : 0
}
