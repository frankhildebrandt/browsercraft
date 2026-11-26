import { antialiasingAuto, resolveEffects } from '../graphics-effects'
import type { GraphicsSettings } from '../graphics-quality'

export type PostStage = 'occlusion' | 'shading' | 'shafts' | 'focus' | 'bloom' | 'exposure' | 'grade' | 'edges' | 'present'

/**
 * Order the post passes for the chosen settings: occlusion and contact shadows darken the lit scene, light
 * shafts scatter into it, the lens blurs and blooms it, the eye adapts, then the image is graded for display.
 */
export function planStages(settings: GraphicsSettings): PostStage[] {
  const effects = resolveEffects(settings)
  const antialiasing = antialiasingAuto(settings)
  const occlusion = effects.ambientOcclusion !== 'off'
  const steps: [PostStage, boolean][] = [
    ['occlusion', occlusion],
    ['shading', occlusion || effects.contactShadows === 'on'],
    ['shafts', effects.lightShafts === 'on'],
    ['focus', effects.depthOfField !== 'off'],
    ['bloom', effects.bloom !== 'off'],
    ['exposure', effects.autoExposure === 'on'],
    ['grade', true],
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
