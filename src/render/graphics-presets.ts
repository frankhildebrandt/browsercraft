import { readGraphics, type GraphicsSettings } from './graphics-quality'

/**
 * Settings no stage overrides: personal taste (tone curve, exposure, grading, photo size) and the render resolution,
 * which the player sets alongside the stage.
 */
const personalKeys = ['imageLook', 'exposure', 'saturation', 'contrast', 'whiteBalance', 'photoScale', 'renderScale'] as const
type PersonalKey = typeof personalKeys[number]
type StageSettings = Omit<GraphicsSettings, PersonalKey>

/** Stage settings on top of the defaults, where every effect follows its profile. */
const stage = (label: string, overrides: Partial<StageSettings>) => {
  const settings: StageSettings = { ...readGraphics({}), ...overrides }
  for (const key of personalKeys) delete (settings as Partial<GraphicsSettings>)[key]
  return { label, settings }
}

/** The steps of the simple graphics slider, from the lightest to the heaviest. */
export const graphicsPresets = [
  stage('Minimal', { quality: 'reduced', textureQuality: 'low' }),
  stage('Niedrig', { quality: 'reduced' }),
  stage('Mittel', { quality: 'normal' }),
  stage('Hoch', { quality: 'ultra' }),
  stage('Sehr hoch', {
    quality: 'ultra', ambientOcclusion: 'medium', contactShadows: 'on', bloom: 'subtle', environmentLighting: 'on',
    parallax: 'on', sharpening: 'light', antialiasing: 'smaa', shadowResolution: '4096', weatherQuality: 'high',
    textureQuality: 'detail512', textureFilter: 16, lightSources: '16', lightSpread: 'near',
  }),
  stage('Kino', { quality: 'cinema', textureQuality: 'detail1024', textureFilter: 16 }),
  stage('Wahnsinn', { quality: 'insane', textureQuality: 'detail1024', textureFilter: 16, rayTracing: true }),
]

const stageKeys = Object.keys(graphicsPresets[0].settings) as (keyof StageSettings)[]

/** Apply stage `index` to `settings`: every performance setting follows the stage, personal taste stays. */
export function applyPreset<T extends GraphicsSettings>(settings: T, index: number): T {
  return { ...settings, ...graphicsPresets[index].settings }
}

/** The stage whose settings `settings` match exactly, or −1 for a custom combination. */
export function matchPreset(settings: GraphicsSettings) {
  return graphicsPresets.findIndex(({ settings: preset }) => stageKeys.every(key => settings[key] === preset[key]))
}
