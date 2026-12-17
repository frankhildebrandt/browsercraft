import type { MetroCrossing, MetroLine, MetroRise, MetroStop, RailPoint } from './network'
import { surfaceStationCell, WIDE_METRO_PLATFORM_END, WIDE_METRO_TRACKS } from './network'
import { profileDistance, profileHeight, trackProfile } from 'slop3.js/navigation/track-profile'

export const CROSSING_SEPARATION = 14
const STATION_CLEARANCE = 30
const RAMP = 132

export const distanceTo = ([l, t, r, b]: MetroCrossing, x: number, z: number) => Math.max(0, l - x, x - r, t - z, z - b)
export function areaGap(a: MetroCrossing, b: MetroCrossing, margin = 0) {
  return Math.max(0, a[0] - b[2] - margin, b[0] - a[2] - margin, a[1] - b[3] - margin, b[1] - a[3] - margin)
}
export const METRO_RAMP_RUN = 4
const heightAt = ({ area, height }: MetroRise, x: number, z: number) => height - distanceTo(area, x, z) / METRO_RAMP_RUN

export function railHeight(line: MetroLine, x: number, z: number) {
  let nearest = Infinity
  for (const crossing of line.crossings ?? []) nearest = Math.min(nearest, distanceTo(crossing, x, z))
  let height = line.height - Math.max(0, 1 - nearest / RAMP) * line.id * CROSSING_SEPARATION
  for (const interchange of line.transferRises ?? []) height = Math.max(height, heightAt(interchange, x, z))
  for (const mountain of line.mountain ?? []) height = Math.max(height, heightAt(mountain, x, z))
  for (const station of line.surfaceStations ?? []) height = Math.max(height, heightAt(station, x, z))
  if (line.surface) height = Math.max(height, heightAt(line.surface, x, z))
  const section = line.profile && trackProfile(line.profile, x, z)
  if (!section) return height
  const surveyed = profileHeight(section, profileDistance(section, x, z))
  return section.authoritative ? surveyed : Math.max(height, surveyed)
}

export function trackBounds(line: MetroLine) {
  return [line.track, line.reverse?.track ?? []].flatMap(track => track.slice(1).map(([x, z], i) => {
    const [ox, oz] = track[i]
    return [Math.min(x, ox), Math.min(z, oz), Math.max(x, ox), Math.max(z, oz)] as MetroCrossing
  }))
}

export function setCrossingGrades(line: MetroLine, before: readonly MetroLine[], stations: readonly MetroStop[], parallel = false, fullPlatform = false) {
  const boxes: MetroCrossing[] = []
  for (const earlier of before.flatMap(trackBounds)) for (const [l, t, r, b] of trackBounds(line)) {
    const [left, top, right, bottom] = earlier
    if (parallel && ((l === r && left === right && Math.abs(l - left) >= 9) ||
      (t === b && top === bottom && Math.abs(t - top) >= 9))) continue
    const reach = STATION_CLEARANCE
    if (l > right + reach || r < left - reach || t > bottom + reach || b < top - reach) continue
    boxes.push([Math.max(l, left) - reach, Math.max(t, top) - reach,
      Math.min(r, right) + reach, Math.min(b, bottom) + reach])
  }
  if (!boxes.length) return
  line.crossings = boxes
  settleCrossingPlatforms(line, stations, fullPlatform)
}

/** Extend the level section under stops added to an existing crossing or its ramps. */
export function settleCrossingPlatforms(line: MetroLine, stations: readonly MetroStop[], fullPlatform: boolean) {
  const boxes = line.crossings
  if (!boxes) return
  const settlePlatform = (stop: MetroStop) => {
    const [x, , z] = stop.rail
    const [rx, , rz] = stop.oppositeRail ?? stop.rail
    if (stop.rail[1] !== line.height) return false
    if (fullPlatform) {
      const end = WIDE_METRO_PLATFORM_END + 1
      const [a, , b] = surfaceStationCell(stop, -end, 0, -4)
      const [c, , d] = surfaceStationCell(stop, end, 0, WIDE_METRO_TRACKS + 4)
      const station: MetroCrossing = [Math.min(a, c), Math.min(b, d), Math.max(a, c), Math.max(b, d)]
      const onRamp = boxes.some(box => areaGap(station, box) < RAMP)
      if (!onRamp) return false
      boxes.push(station)
    } else {
      if (Math.min(railHeight(line, x, z), railHeight(line, rx, rz)) === line.height) return false
      boxes.push([Math.min(x, rx) - 16, Math.min(z, rz) - 16, Math.max(x, rx) + 16, Math.max(z, rz) + 16])
    }
    const y = line.height - line.id * CROSSING_SEPARATION
    stop.rail[1] = y
    if (stop.oppositeRail) stop.oppositeRail[1] = y
    stop.platform[1] = y + 1
    return true
  }
  // Extending a crossing for one full platform can bring the approach of an earlier stop onto its ramp.
  for (let pass = 0; pass < (fullPlatform ? stations.length : 1); pass++) {
    let changed = false
    for (const stop of stations) if (settlePlatform(stop)) changed = true
    if (!changed) break
  }
}

export function openAir(line: MetroLine, x: number, z: number) {
  const section = line.profile && trackProfile(line.profile, x, z)
  if (section) {
    const distance = profileDistance(section, x, z)
    const daylight = section.daylight.some(([start, end]) => distance >= start && distance <= end)
    if (daylight || section.authoritative) return daylight
  }
  return (!!line.surface && distanceTo(line.surface.area, x, z) === 0) ||
    (line.surfaceStations?.some(station => distanceTo(station.area, x, z) === 0) ?? false)
}

export function gradedSegments(line: MetroLine, from: RailPoint, to: RailPoint) {
  if (!line.crossings && !line.surface && !line.mountain && !line.surfaceStations && !line.transferRises && !line.profile) return [{ from, to, y: line.height, exposed: false }]
  const steps = Math.abs(to[0] - from[0]) + Math.abs(to[1] - from[1])
  const dx = Math.sign(to[0] - from[0]), dz = Math.sign(to[1] - from[1])
  const result = []
  let start = from, end = from, y = Math.round(railHeight(line, ...from)), exposed = openAir(line, ...from)
  for (let i = 1; i <= steps; i++) {
    const point: RailPoint = [from[0] + i * dx, from[1] + i * dz]
    const nextY = Math.round(railHeight(line, ...point))
    const nextExposed = openAir(line, ...point)
    if (nextY !== y || nextExposed !== exposed) {
      result.push({ from: start, to: end, y, exposed })
      start = point
      y = nextY
      exposed = nextExposed
    }
    end = point
  }
  result.push({ from: start, to: end, y, exposed })
  return result
}
