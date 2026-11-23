import type { expansionProfile } from './expanded-biomes'

type Relief = NonNullable<ReturnType<typeof expansionProfile>>['relief']
const hill = (distance: number) => Math.max(0, 1 - distance)

export function smoothRelief(low: number, high: number, value: number) {
  const t = Math.max(0, Math.min(1, (value - low) / (high - low)))
  return t * t * (3 - 2 * t)
}

export function rockTerraces(height: number, step: number) {
  const level = Math.floor(height / step)
  return step * (level + smoothRelief(.26, .74, height / step - level))
}

/** Combine broad noise with a characteristic landform in island coordinates. */
export function expandedRelief(
  [base, broadGain, hillsGain, detailGain, shape, gain]: Relief,
  x: number, z: number, broad: number, hills: number, detail: number,
) {
  const distance = Math.hypot(x / 48, z / 40)
  const river = Math.abs(x - Math.sin(z / 23) * 14)
  const ridge = 1 - Math.abs(hills * 2 - 1)
  let feature: number
  switch (shape) {
    case 'grove': feature = hill(distance) ** 1.25; break
    case 'ridge': feature = Math.max(hill(distance) ** 1.3, ridge ** 3 * .55); break
    case 'basin': feature = -(hill(distance) ** 2); break
    case 'delta': feature = -hill(Math.min(river, Math.abs(z + Math.sin(x / 15) * 13)) / 12); break
    case 'dune': feature = (.5 + .5 * Math.sin(x * .11 + z * .06 + broad * 4)) ** 3; break
    case 'karst': feature = Math.max(0, (hills * .65 + broad * .35 - .32) / .68) ** .7; break
    case 'canyon': feature = Math.min(1, river / 27) ** .8 - 1; break
  }
  const height = base + broad * broadGain + hills * hillsGain + detail * detailGain + feature * gain
  return shape === 'canyon' && river > 6 ? Math.round(height / 3) * 3 : height
}
