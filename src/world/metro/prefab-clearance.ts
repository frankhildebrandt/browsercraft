import type { Terrain } from '../terrain'
import { areaGap, METRO_RAMP_RUN } from './grades'
import type { MetroCrossing } from './network'

export const tunnelCover = 9
const tunnelRadius = 5

/** A raised platform needs enough track to descend below the lowest foundation on its approaches. */
export function prefabGradeLimit(terrain: Terrain, station: MetroCrossing, tracks?: readonly MetroCrossing[]) {
  let limit = Infinity
  for (const p of terrain.surfacePrefabs) {
    const site: MetroCrossing = [p.minX, p.minZ, p.maxX, p.maxZ]
    if (tracks && !tracks.some(track => areaGap(track, site, tunnelRadius) === 0)) continue
    const run = areaGap(station, site, tunnelRadius)
    limit = Math.min(limit, p.minY - tunnelCover + Math.floor(run / METRO_RAMP_RUN))
  }
  return limit
}
