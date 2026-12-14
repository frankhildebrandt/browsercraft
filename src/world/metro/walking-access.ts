import type { Vec3 } from '../grid'
import type { TrailGround } from '../graded-trail'
import type { MetroStop } from './network'
import { stairCell } from './stairs'

export type MetroWalkingEntrance = Pick<MetroStop, 'axis' | 'entrance' | 'trailApproach' | 'trail'> &
  Partial<Pick<MetroStop, 'rail' | 'surface' | 'straightStairs'>>

/** Match the public landing at the open end of the station's built approach. */
export function metroWalkingLanding(stop: MetroWalkingEntrance): Vec3 {
  const [x, y, z] = stop.entrance.map(Math.floor)
  const axis = stop.axis * 2
  const end = stop.surface && stop.rail ? stop.entrance[axis] - stop.rail[axis] : 0
  const offset = end ? (stop.trail ? 0 : Math.sign(end)) : stop.straightStairs ? 1 : 2 + (stop.trailApproach ?? 0)
  return [x + (stop.axis === 0 ? offset : 0), y - 1, z + (stop.axis === 1 ? offset : 0)]
}

export function reservesStationStairs(stop: MetroStop, x: number, z: number) {
  if (stop.surface) return false
  if (!stop.oppositeRail) return Math.abs(x - Math.floor(stop.shaft[0])) <= 3 && Math.abs(z - Math.floor(stop.shaft[2])) <= 3
  const shift = stop.straightStairs ? stop.entrance[1] - stop.platform[1] + 1 : 0
  const [sx, , sz] = stairCell(stop, 0, 0, 0)
  const along = stop.axis === 0 ? x - sx : z - sz
  const side = (stop.axis === 0 ? z - sz : x - sx) * stop.side
  return along >= (stop.straightStairs ? 4 : -8) && along <= 10 + shift + (stop.trailApproach ?? 0) &&
    side >= -3 && side <= 7
}

const trailheadOffsets = [24, 40, 12, 6].flatMap(distance => [[distance, 0], [distance, -7], [distance, 7]])
  .concat([[0, -5], [0, 5]])

/** Prefer a trailhead ahead of the exit, then try both sides along a narrow shore or slope. */
export function metroTrailStarts(stop: MetroStop, [x, , z]: Vec3, ground: TrailGround) {
  const axis = stop.axis * 2
  const out = stop.surface ? Math.sign(stop.entrance[axis] - stop.rail[axis]) : 1
  return trailheadOffsets.flatMap(([distance, side]) => {
    const at = stop.axis === 0 ? ground(x + out * distance, z + side) : ground(x + side, z + out * distance)
    return at ? [at] : []
  })
}
