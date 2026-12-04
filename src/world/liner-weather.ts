import type { Vec3 } from './grid'
import { LINER_ID } from './liner-port'
import type { LandmarkView } from './prefabs/island/landmark-view'
import type { WeatherFrame } from './weather'
import { patterns } from './weather-patterns'

/** How far beyond ship and quay the coal smoke of the berth still dims the air. */
export const HAZE_REACH = 96
const LABEL_FROM = .5
const haze = patterns.harbourHaze

type Berth = Pick<LandmarkView, 'minX' | 'maxX' | 'minZ' | 'maxZ'> & { design: Pick<LandmarkView['design'], 'id'> }

/** Strength from 0 to 1 of the harbour haze at a position: full over ship and quay, gone `HAZE_REACH` away. */
export function harbourHaze(sites: Iterable<Berth>, [x, , z]: Vec3) {
  let strength = 0
  for (const { design, minX, maxX, minZ, maxZ } of sites) {
    if (design.id !== LINER_ID) continue
    const distance = Math.hypot(Math.max(minX - x, 0, x - maxX), Math.max(minZ - z, 0, z - maxZ))
    strength = Math.max(strength, 1 - distance / HAZE_REACH)
  }
  return strength
}

/**
 * Lay the air of a working harbour over the island weather: soot flakes, a veil of smoke and a duller sky.
 * Weather that is already heavier stays as it is.
 */
export function underHarbourHaze(frame: WeatherFrame, strength: number): WeatherFrame {
  if (strength <= 0) return frame
  const raised = (key: 'cloud' | 'fog' | 'ash') => Math.max(frame[key], frame[key] + (haze[key] - frame[key]) * strength)
  const named = strength >= LABEL_FROM && !frame.label.startsWith(haze.label)
  return {
    ...frame, cloud: raised('cloud'), fog: raised('fog'), ash: raised('ash'),
    label: named ? `${frame.label} · Kohlenrauch am Kai` : frame.label,
  }
}
