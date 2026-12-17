import { captureRatio } from 'slop3.js/three/capture'
import { antialiasingAuto, pick, readEffects, type EffectSettings, type GradeSettings } from './graphics-effects'
import { hiresSide } from './materials/hires-layout'
import { readWeatherQuality, type WeatherQuality } from './weather-quality'

export const graphicsProfiles = {
  reduced: { label: 'Reduziert', scale: .62, width: 1920, height: 1080, shadowSize: 0, reflectionWidth: 0, lights: 4, lightSpread: 'caves' },
  normal: { label: 'Realistisch', scale: 1, width: 1920, height: 1080, shadowSize: 1536, reflectionWidth: 768, lights: 8, lightSpread: 'caves' },
  ultra: { label: 'Ultra', scale: 1.4, width: 2560, height: 1440, shadowSize: 2048, reflectionWidth: 1280, lights: 8, lightSpread: 'caves' },
  cinema: {
    label: 'Kino · übertrieben', scale: 2, width: 3840, height: 2160, shadowSize: 4096, reflectionWidth: 1920, lights: 64, lightSpread: 'far',
  },
  insane: {
    label: 'Wahnsinn · nur starke GPUs', scale: 3, width: 5760, height: 3240, shadowSize: 8192, reflectionWidth: 2560, lights: 128,
    lightSpread: 'wide',
  },
} as const

export const materialShaders = { auto: 'Automatisch', classic: 'Klassisch', pbr: 'PBR · Materialrelief' } as const
export const antialiasingModes = {
  auto: 'Automatisch', off: 'Aus', fxaa: 'FXAA', smaa: 'SMAA', msaa4: 'MSAA 4×', msaa8: 'MSAA 8×', taa: 'TAA · temporal',
} as const
export const imageLooks = { filmic: 'Filmisch · ACES', natural: 'Natürlich · AgX', neutral: 'Neutral' } as const
export const renderScales = {
  auto: 'Automatisch', '25': '25 %', '50': '50 %', '75': '75 %', '100': '100 %', '125': '125 %', '150': '150 %', '200': '200 % · Supersampling',
  '300': '300 %', '400': '400 % · Wahnsinn',
} as const
/** Display order of the render scales; JavaScript would list numeric keys before `auto`. */
export const renderScaleSteps = ['auto', '25', '50', '75', '100', '125', '150', '200', '300', '400'] as const
export const shadowResolutions = {
  auto: 'Profil', off: 'Aus', '1024': '1024 px', '2048': '2048 px', '4096': '4096 px', '8192': '8192 px',
} as const
/** Display order of the shadow map sizes, with the profile choice and "off" first. */
export const shadowResolutionSteps = ['auto', 'off', '1024', '2048', '4096', '8192'] as const
/** Filter radius in texels of the reference 1536 px map; larger maps scale it to keep the world-space penumbra. */
export const shadowSoftnesses = {
  auto: { label: 'Automatisch', radius: 2 }, sharp: { label: 'Scharf', radius: 1 },
  soft: { label: 'Weich', radius: 2 }, wide: { label: 'Sehr weich', radius: 4 },
} as const
/** How many light sources light surfaces directly as point lights, nearest and spread over areas first. */
export const lightSourceCounts = {
  auto: 'Profil', '4': '4', '8': '8', '16': '16', '32': '32', '64': '64', '128': '128',
} as const
export const lightSourceSteps = ['auto', '4', '8', '16', '32', '64', '128'] as const
/**
 * How far light spreads block by block through the light field: only in caves and rooms, or also in the open,
 * where it lights the surroundings of every lamp beyond the point light budget. Width is horizontal, in blocks.
 */
export const lightSpreads = {
  auto: { label: 'Profil', width: 0, outdoors: false },
  caves: { label: 'Nur Höhlen und Innenräume', width: 64, outdoors: false },
  near: { label: 'Überall · 64 Blöcke', width: 64, outdoors: true },
  far: { label: 'Überall · 128 Blöcke', width: 128, outdoors: true },
  wide: { label: 'Überall · 192 Blöcke', width: 192, outdoors: true },
} as const
/** Height of the light field in blocks, enough for buildings and cave floors around the player. */
const LIGHT_FIELD_HEIGHT = 64

/** Photo resolution as a multiple of the screen. */
export const photoScales = { '2': '2-fach', '3': '3-fach', '4': '4-fach' } as const
export const weatherChoices = { auto: 'Automatisch', normal: 'Normal', high: 'Hoch', ultra: 'Ultra', extreme: 'Extrem' } as const
export const textureQualities = {
  high: { label: 'Hoch', mip: 0, detail: 0 }, medium: { label: 'Mittel', mip: 1, detail: 0 },
  low: { label: 'Niedrig', mip: 2, detail: 0 },
  detail256: { label: 'Nahdetails', mip: 0, detail: 256 }, detail512: { label: 'Nahdetails', mip: 0, detail: 512 },
  detail1024: { label: 'Nahdetails', mip: 0, detail: 1024 },
  hires256: { label: 'HiRes', mip: 0, detail: 256 }, hires512: { label: 'HiRes', mip: 0, detail: 512 },
  hires1024: { label: 'HiRes', mip: 0, detail: 1024 },
} as const
export const textureFilters = [4, 8, 16] as const
export type TextureQuality = keyof typeof textureQualities
export type DetailResolution = typeof textureQualities[TextureQuality]['detail']
export type AntialiasingMode = Exclude<keyof typeof antialiasingModes, 'auto'>

const REFERENCE_SHADOW_SIZE = 1536
/** Largest render dimension a manual render scale or a photo may reach. */
const MAX_RENDER_SIZE = 8192

export interface GraphicsSettings extends EffectSettings, GradeSettings {
  quality: keyof typeof graphicsProfiles
  shader: keyof typeof materialShaders
  rayTracing: boolean
  renderScale: keyof typeof renderScales
  shadowResolution: keyof typeof shadowResolutions
  shadowSoftness: keyof typeof shadowSoftnesses
  lightSources: keyof typeof lightSourceCounts
  lightSpread: keyof typeof lightSpreads
  textureQuality: TextureQuality
  textureFilter: typeof textureFilters[number]
  antialiasing: keyof typeof antialiasingModes
  imageLook: keyof typeof imageLooks
  weatherQuality: WeatherQuality | 'auto'
  photoScale: keyof typeof photoScales
}

/** Read stored graphics settings, replacing every unknown value by the default of the classic profiles. */
export function readGraphics(value: Partial<Record<keyof GraphicsSettings, unknown>>): GraphicsSettings {
  const { textureFilter } = value
  return {
    quality: pick(graphicsProfiles, value.quality, 'normal'),
    shader: pick(materialShaders, value.shader, 'auto'),
    rayTracing: value.rayTracing === true,
    renderScale: pick(renderScales, String(value.renderScale), 'auto'),
    shadowResolution: pick(shadowResolutions, String(value.shadowResolution), 'auto'),
    shadowSoftness: pick(shadowSoftnesses, value.shadowSoftness, 'auto'),
    lightSources: pick(lightSourceCounts, String(value.lightSources), 'auto'),
    lightSpread: pick(lightSpreads, value.lightSpread, 'auto'),
    textureQuality: pick(textureQualities, value.textureQuality, 'high'),
    textureFilter: textureFilter === 8 || textureFilter === 16 ? textureFilter : 4,
    antialiasing: pick(antialiasingModes, value.antialiasing, 'auto'),
    imageLook: pick(imageLooks, value.imageLook, 'filmic'),
    weatherQuality: readWeatherQuality(value.weatherQuality),
    photoScale: pick(photoScales, String(value.photoScale), '2'),
    ...readEffects(value),
  }
}

const graphicsKeys = new Set<string>(Object.keys(readGraphics({})))

/** Whether a preference belongs to the graphics settings, so changing it has to reconfigure the renderer. */
export function isGraphicsSetting(key: string) { return graphicsKeys.has(key) }

export function highResolution(quality: TextureQuality): boolean {
  return quality.startsWith('hires')
}

/** Fit the complete texture, including the borders around each material in the HiRes atlas. */
export function detailResolution(quality: TextureQuality, maxSize: number): DetailResolution {
  const { detail } = textureQualities[quality]
  const hires = highResolution(quality)
  return ([1024, 512, 256] as const).find(size => size <= detail && (hires ? hiresSide(size) : size) <= maxSize) ?? 0
}

/** Whether the direct canvas path smooths edges with FXAA after drawing. */
export function useAntialiasing(settings: GraphicsSettings) {
  return antialiasingAuto(settings) === 'fxaa'
}

/** The weather quality in effect: the cinema profiles raise `auto` to Ultra and Extreme. */
export function activeWeather({ quality, weatherQuality }: GraphicsSettings): WeatherQuality {
  if (weatherQuality !== 'auto') return weatherQuality
  return quality === 'insane' ? 'extreme' : quality === 'cinema' ? 'ultra' : 'normal'
}

/** Settings for a photo: the insane profile at the chosen multiple of the screen, manual choices kept. */
export function photoGraphics(settings: GraphicsSettings): GraphicsSettings {
  return { ...settings, quality: 'insane', renderScale: `${Number(settings.photoScale) * 100}` as GraphicsSettings['renderScale'] }
}

export function activeShader({ quality, shader }: GraphicsSettings) {
  return shader === 'auto' ? quality === 'reduced' ? 'classic' : 'pbr' : shader
}

/**
 * Return the canvas pixel ratio for a CSS size. The profile scale applies relative to CSS pixels and stops at the
 * profile resolution; a manual render scale multiplies the device ratio up to MAX_RENDER_SIZE per axis.
 */
export function renderPixelRatio(settings: GraphicsSettings, width: number, height: number, deviceRatio: number) {
  const { quality, renderScale } = settings
  if (renderScale !== 'auto') {
    return captureRatio(width, height, {
      width: MAX_RENDER_SIZE, height: MAX_RENDER_SIZE, scale: deviceRatio * Number(renderScale) / 100,
    })
  }
  const profile = graphicsProfiles[quality]
  const scale = quality === 'reduced' || quality === 'normal' ? Math.min(deviceRatio, profile.scale) : profile.scale
  return captureRatio(width, height, { width: profile.width, height: profile.height, scale })
}

/** The drawing buffer size in pixels for a CSS size, as the canvas will be sized for these settings. */
export function renderSize(settings: GraphicsSettings, width: number, height: number, deviceRatio: number): [number, number] {
  const ratio = renderPixelRatio(settings, width, height, deviceRatio)
  return [Math.floor(width * ratio), Math.floor(height * ratio)]
}

/** Return how many point lights light surfaces and the size of the light field, and whether it lights the open. */
export function lightSetup({ quality, lightSources, lightSpread }: GraphicsSettings) {
  const profile = graphicsProfiles[quality]
  const spread = lightSpreads[lightSpread === 'auto' ? profile.lightSpread : lightSpread]
  return {
    count: lightSources === 'auto' ? profile.lights : Number(lightSources),
    field: { width: spread.width, height: LIGHT_FIELD_HEIGHT, outdoors: spread.outdoors },
  }
}

/** Return the sun shadow map size (0 = off) and its PCF radius in texels. */
export function shadowSetup(settings: GraphicsSettings) {
  const { shadowResolution, shadowSoftness, quality } = settings
  const size = shadowResolution === 'auto' ? graphicsProfiles[quality].shadowSize
    : shadowResolution === 'off' ? 0 : Number(shadowResolution)
  return size ? { size, radius: shadowSoftnesses[shadowSoftness].radius * size / REFERENCE_SHADOW_SIZE } : { size: 0, radius: 0 }
}
