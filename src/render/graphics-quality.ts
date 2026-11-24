import { readWeatherQuality, type WeatherQuality } from './weather-quality'

export const graphicsProfiles = {
  reduced: { label: 'Reduziert', scale: .62, width: 1920, height: 1080, shadowSize: 0, reflectionWidth: 0 },
  normal: { label: 'Realistisch', scale: 1, width: 1920, height: 1080, shadowSize: 1536, reflectionWidth: 768 },
  ultra: { label: 'Ultra', scale: 1.4, width: 2560, height: 1440, shadowSize: 2048, reflectionWidth: 1280 },
} as const

export const materialShaders = { auto: 'Automatisch', classic: 'Klassisch', pbr: 'PBR · Materialrelief' } as const
export const antialiasingModes = { auto: 'Automatisch', off: 'Aus', fxaa: 'FXAA' } as const
export const imageLooks = { filmic: 'Filmisch · ACES', natural: 'Natürlich · AgX', neutral: 'Neutral' } as const
export const textureQualities = {
  high: { label: 'Hoch', mip: 0, detail: 0 }, medium: { label: 'Mittel', mip: 1, detail: 0 },
  low: { label: 'Niedrig', mip: 2, detail: 0 },
  detail256: { label: 'Nahdetails', mip: 0, detail: 256 }, detail512: { label: 'Nahdetails', mip: 0, detail: 512 },
  detail1024: { label: 'Nahdetails', mip: 0, detail: 1024 },
} as const
export const textureFilters = [4, 8, 16] as const
export type TextureQuality = keyof typeof textureQualities
export type DetailResolution = typeof textureQualities[TextureQuality]['detail']

export interface GraphicsSettings {
  quality: keyof typeof graphicsProfiles
  shader: keyof typeof materialShaders
  rayTracing: boolean
  textureQuality: TextureQuality
  textureFilter: typeof textureFilters[number]
  antialiasing: keyof typeof antialiasingModes
  imageLook: keyof typeof imageLooks
  weatherQuality: WeatherQuality
}

export function readGraphics(value: Partial<Record<keyof GraphicsSettings, unknown>>): GraphicsSettings {
  const { quality, shader, textureQuality, textureFilter, antialiasing, imageLook } = value
  return {
    quality: quality === 'reduced' || quality === 'ultra' ? quality : 'normal',
    shader: shader === 'classic' || shader === 'pbr' ? shader : 'auto',
    rayTracing: value.rayTracing === true,
    textureQuality: typeof textureQuality === 'string' && Object.hasOwn(textureQualities, textureQuality)
      ? textureQuality as TextureQuality : 'high',
    textureFilter: textureFilter === 8 || textureFilter === 16 ? textureFilter : 4,
    antialiasing: antialiasing === 'off' || antialiasing === 'fxaa' ? antialiasing : 'auto',
    imageLook: imageLook === 'natural' || imageLook === 'neutral' ? imageLook : 'filmic',
    weatherQuality: readWeatherQuality(value.weatherQuality),
  }
}

export function detailResolution(quality: TextureQuality, maxSize: number): DetailResolution {
  const { detail } = textureQualities[quality]
  return ([1024, 512, 256] as const).find(size => size <= detail && size <= maxSize) ?? 0
}

export function useAntialiasing({ quality, antialiasing }: GraphicsSettings) {
  return antialiasing === 'fxaa' || antialiasing === 'auto' && quality === 'ultra'
}

export function activeShader({ quality, shader }: GraphicsSettings) {
  return shader === 'auto' ? quality === 'reduced' ? 'classic' : 'pbr' : shader
}
