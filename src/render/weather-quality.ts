export const weatherProfiles = {
  normal: { label: 'Normal', detail: 0, particles: 1, volumeSteps: 0, splashes: 0 },
  high: { label: 'Hoch', detail: 1, particles: 1.55, volumeSteps: 9, splashes: 400 },
  ultra: { label: 'Ultra', detail: 2, particles: 2, volumeSteps: 16, splashes: 760 },
  extreme: { label: 'Extrem', detail: 2, particles: 3, volumeSteps: 26, splashes: 1400 },
} as const

/** The densest profile; particle buffers are sized for it once. */
export const densestWeather = weatherProfiles.extreme

export type WeatherQuality = keyof typeof weatherProfiles
export type WeatherProfile = typeof weatherProfiles[WeatherQuality]

/** Read a stored weather quality; `auto` lets the graphics profile decide. */
export function readWeatherQuality(value: unknown): WeatherQuality | 'auto' {
  return typeof value === 'string' && Object.hasOwn(weatherProfiles, value) ? value as WeatherQuality : 'auto'
}
