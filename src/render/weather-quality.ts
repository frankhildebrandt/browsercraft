export const weatherProfiles = {
  normal: { label: 'Normal', detail: 0, particles: 1, volumeSteps: 0, splashes: 0 },
  high: { label: 'Hoch', detail: 1, particles: 1.55, volumeSteps: 9, splashes: 400 },
  ultra: { label: 'Ultra', detail: 2, particles: 2, volumeSteps: 16, splashes: 760 },
} as const

export type WeatherQuality = keyof typeof weatherProfiles
export type WeatherProfile = typeof weatherProfiles[WeatherQuality]

export function readWeatherQuality(value: unknown): WeatherQuality {
  return value === 'high' || value === 'ultra' ? value : 'normal'
}
