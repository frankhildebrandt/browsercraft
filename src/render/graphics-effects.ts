import type { GraphicsSettings } from './graphics-quality'

const off = 'Aus'
const toggle = { off, on: 'An' } as const

/** Declare an effect whose automatic choice is off in every profile except the cinema one. */
function effect<const O extends Record<string, string>>(label: string, options: O, cinema: Exclude<keyof O, 'off'> & string) {
  return { label, options: { auto: 'Automatisch', ...options }, cinema }
}

/** Image effects and material features beyond the classic profiles. `auto` follows the graphics profile. */
export const effectSettings = {
  bloom: effect('Lichtschein · Bloom', { off, subtle: 'Dezent', strong: 'Stark' }, 'subtle'),
  lightShafts: effect('Lichtstrahlen', toggle, 'on'),
  autoExposure: effect('Augenadaption', toggle, 'on'),
  environmentLighting: effect('Umgebungslicht · IBL', toggle, 'on'),
  ambientOcclusion: effect('Umgebungsverdeckung · GTAO', { off, medium: 'Mittel', high: 'Hoch' }, 'high'),
  contactShadows: effect('Kontaktschatten', toggle, 'on'),
  parallax: effect('Parallax-Relief', toggle, 'on'),
  screenReflections: effect('Bildraum-Spiegelungen', toggle, 'on'),
  sharpening: effect('Nachschärfen · CAS', { off, light: 'Leicht', strong: 'Stark' }, 'light'),
  depthOfField: effect('Tiefenschärfe', { off, subtle: 'Dezent', cinematic: 'Filmisch' }, 'subtle'),
  vignette: effect('Vignette', toggle, 'on'),
  filmGrain: effect('Filmkorn', toggle, 'on'),
  chromaticAberration: effect('Chromatische Aberration', toggle, 'on'),
} as const

/** Color grading sliders; the neutral value leaves the image untouched. */
export const gradeRanges = {
  exposure: { label: 'Belichtung', min: -2, max: 2, step: .1, neutral: 0 },
  saturation: { label: 'Sättigung', min: .5, max: 1.5, step: .05, neutral: 1 },
  contrast: { label: 'Kontrast', min: .5, max: 1.5, step: .05, neutral: 1 },
} as const

/** Material features that change shaders but need no post-processing pass. */
const materialEffects: readonly EffectKey[] = ['environmentLighting', 'parallax']

export type EffectKey = keyof typeof effectSettings
type EffectOption<K extends EffectKey> = keyof typeof effectSettings[K]['options'] & string
export type EffectSettings = { [K in EffectKey]: EffectOption<K> }
export type ResolvedEffects = { [K in EffectKey]: Exclude<EffectOption<K>, 'auto'> }
export type GradeKey = keyof typeof gradeRanges
export type GradeSettings = Record<GradeKey, number>

export const effectKeys = Object.keys(effectSettings) as EffectKey[]
export const gradeKeys = Object.keys(gradeRanges) as GradeKey[]

/** Return `value` if the table offers it, otherwise `fallback`. */
export function pick<T extends string>(options: Readonly<Record<T, unknown>>, value: unknown, fallback: T): T {
  return typeof value === 'string' && Object.hasOwn(options, value) ? value as T : fallback
}

/** Read stored effect choices and grading values, replacing unknown entries with neutral defaults. */
export function readEffects(value: Partial<Record<string, unknown>>): EffectSettings & GradeSettings {
  const effects = Object.fromEntries(effectKeys.map(key => [key, pick(effectSettings[key].options, value[key], 'auto')]))
  const grades = Object.fromEntries(gradeKeys.map(key => {
    const { min, max, neutral } = gradeRanges[key]
    const raw = value[key]
    return [key, typeof raw === 'number' && Number.isFinite(raw) ? Math.min(max, Math.max(min, raw)) : neutral]
  }))
  return { ...effects, ...grades } as EffectSettings & GradeSettings
}

/** Replace every automatic choice by what the graphics profile asks for. */
export function resolveEffects(settings: GraphicsSettings): ResolvedEffects {
  const cinema = settings.quality === 'cinema'
  return Object.fromEntries(effectKeys.map(key => {
    const chosen = settings[key]
    return [key, chosen !== 'auto' ? chosen : cinema ? effectSettings[key].cinema : 'off']
  })) as ResolvedEffects
}

/** Whether a frame has to be drawn into the HDR target instead of straight onto the canvas. */
export function usesPostPipeline(settings: GraphicsSettings) {
  const effects = resolveEffects(settings)
  const imageEffect = effectKeys.some(key => !materialEffects.includes(key) && effects[key] !== 'off')
  const graded = settings.saturation !== gradeRanges.saturation.neutral || settings.contrast !== gradeRanges.contrast.neutral
  return imageEffect || graded || settings.antialiasing.startsWith('msaa') || settings.antialiasing === 'smaa'
    || antialiasingAuto(settings) === 'smaa'
}

/** The edge smoothing the profile picks when the player leaves it on automatic. */
export function antialiasingAuto({ quality, antialiasing }: GraphicsSettings) {
  if (antialiasing !== 'auto') return antialiasing
  return quality === 'cinema' ? 'smaa' : quality === 'ultra' ? 'fxaa' : 'off'
}
