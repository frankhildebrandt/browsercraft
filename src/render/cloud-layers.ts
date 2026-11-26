import type { WeatherFrame } from '../world/weather'

export function cloudLayers({ cloud, rain, snow, storms }: WeatherFrame) {
  const front = Math.max(rain, snow * .9, storms)
  return [
    { base: 482 - 279 * front, thickness: 110 + 151 * front, cover: cloud, weight: 1 },
    { base: 904 - 146 * front, thickness: 140 + 104 * front,
      cover: cloud * .78 + front * .16, weight: Math.min(1, cloud * 2.15 + front * .42) },
  ]
}
