import type { Vec3 } from '../grid'
import type { Terrain } from '../terrain'
import { areaGap, CROSSING_SEPARATION, settleCrossingPlatforms, trackBounds } from './grades'
import { inStarterClearing } from './clearing'
import { METRO_TERMINAL_RUN } from './harbor-clearance'
import { METRO_SHAFT_SHIFT, stationFootprint, WIDE_METRO_SHAFT, WIDE_METRO_TRACKS,
  type MetroCrossing, type MetroLine, type MetroStop, type RailPoint } from './network'
import { pairedRuns, trackCrossings } from './track-crossings'
import { insertStop } from './track-distance'
import { canStackPlatforms } from './platform-stair'
import { INTERCHANGE_LEVEL, LANDING_LENGTH, STRAIGHT_STAIR_START } from './stairs'

const distance = (stop: MetroStop, [x, z]: RailPoint) => Math.hypot(stop.platform[0] - x - .5, stop.platform[2] - z - .5)
const offsets = [0, -34, 16, -20, -48, 32, -64, 48, -96, 96, -112, 112]
const straightStart = METRO_SHAFT_SHIFT + STRAIGHT_STAIR_START

interface CrossingSite {
  stop: MetroStop
  visits?: { from: RailPoint; back: RailPoint; outward: number; returning: number }
  direct?: true
}

/** Reserve the tower at its actual offset, including a long approach between parallel rails. */
function stairArea(stop: MetroStop) {
  const origin = { axis: stop.axis, side: stop.side, rail: stop.shaft }
  if (!stop.straightStairs) return stationFootprint(origin, -7, 9, -2, 6)
  const rise = INTERCHANGE_LEVEL - stop.platform[1] + stop.line * CROSSING_SEPARATION
  return stationFootprint(origin, STRAIGHT_STAIR_START, STRAIGHT_STAIR_START - 1 + rise + LANDING_LENGTH, -2, 2)
}

/** A straight flight can pass between overlapping pairs of tracks where a switchback is too wide. */
function fitStairs(stop: MetroStop, above: MetroCrossing[], reserved: MetroCrossing[], limit: number, rise: number) {
  const clear = (area: MetroCrossing) => above.every(track => areaGap(area, track) >= 3) &&
    reserved.every(other => areaGap(area, other) >= 7)
  const across = (1 - stop.axis) * 2
  for (const shift of [0, -1, 1]) {
    if (!clear(stationFootprint(stop, 0, 16, 4 + shift, 12 + shift))) continue
    stop.shaft[across] += stop.side * shift
    return true
  }
  const end = straightStart - 1 + rise
  if (end > limit) return false
  for (const shift of [0, -1, 1, -2, 2, -3, 3]) {
    const center = WIDE_METRO_TRACKS / 2 + shift
    if (!clear(stationFootprint(stop, straightStart, end + LANDING_LENGTH, center - 2, center + 2))) continue
    stop.shaft[across] = stop.platform[across] + stop.side * shift
    stop.straightStairs = true
    return true
  }
  return false
}

/** Prefer a local stop or a direct platform stair, then minimize the walk to a free shaft. */
function crossingStop(terrain: Terrain, lines: MetroLine[], stops: MetroStop[], line: MetroLine, at: RailPoint,
  partner: number, upper?: MetroStop): CrossingSite {
  const existing = stops.filter(s => s.line === line.id).sort((a, b) => distance(a, at) - distance(b, at))[0]
  const peer = existing.interchange === undefined ? undefined :
    stops.find(s => s.interchange === existing.interchange && s.line === partner)
  if (distance(existing, at) <= 64 && (!peer || distance(peer, at) <= 96)) return { stop: existing }
  const above = lines.slice(0, line.id).flatMap(trackBounds)
  const reserved = stops.map(stairArea)
  if (upper && !stops.includes(upper)) reserved.push(stairArea(upper))
  const rise = INTERCHANGE_LEVEL - (line.height + 1 - line.id * CROSSING_SEPARATION)
  let best: CrossingSite = { stop: existing }
  let shortest = Infinity
  for (const { axis, side, v, min, max, outward, returning } of pairedRuns(line)) {
    if (min + METRO_TERMINAL_RUN * 2 > max || Math.abs(v + side * WIDE_METRO_TRACKS / 2 - at[1 - axis]) > 75) continue
    for (const delta of offsets) {
      const u = Math.max(min + METRO_TERMINAL_RUN, Math.min(max - METRO_TERMINAL_RUN, at[axis] + delta))
      if (Math.abs(u - at[axis]) > 112) continue
      const point = (across: number, along = 0): RailPoint => axis === 0 ? [u + along, v + side * across] : [v + side * across, u + along]
      const pos = (across: number, height: number, along = 0): Vec3 => {
        const [x, z] = point(across, along)
        return [x + .5, height, z + .5]
      }
      const platform = pos(WIDE_METRO_TRACKS / 2, line.height + 1)
      const stop: MetroStop = { id: stops.length, line: line.id, name: '', hub: false, wide: true, enclosedStairs: true,
        axis, side, style: line.style, rail: pos(0, line.height), oppositeRail: pos(WIDE_METRO_TRACKS, line.height),
        platform, shaft: pos(WIDE_METRO_SHAFT, INTERCHANGE_LEVEL, METRO_SHAFT_SHIFT), entrance: [...platform], sharedEntrance: 'underground' }
      const center = point(WIDE_METRO_TRACKS / 2)
      if (stops.some(s => s.line === line.id && distance(s, center) < 48)) continue
      const room = stationFootprint(stop)
      if (terrain.dock.reserves(room[0], room[2], room[1], room[3]) || inStarterClearing(terrain, ...room)) continue
      const visits = { outward, returning, from: point(0), back: point(WIDE_METRO_TRACKS) }
      if (upper && canStackPlatforms(upper, stop, lines)) return { stop, visits, direct: true }
      if (!fitStairs(stop, above, reserved, max - u - 4, rise)) continue
      const walk = distance(stop, at) + (stop.straightStairs ? rise : 0)
      if (walk >= shortest) continue
      best = { stop, visits }
      shortest = walk
    }
  }
  return best
}

/** Add both visits together. The reverse ring has its own circuit, other lines turn back on themselves. */
function addStation(line: MetroLine, stops: MetroStop[], { stop, visits }: CrossingSite) {
  if (!visits) return
  const { from, back, outward, returning } = visits
  stop.id = stops.length
  insertStop(line.reverse ?? line, back, returning, stop.id, true)
  insertStop(line, from, outward, stop.id)
  stops.push(stop)
}

/** Reuse nearby stops and connect the remaining physical crossings after the routes are known. */
export function connectCrossings(terrain: Terrain, lines: MetroLine[], stops: MetroStop[], name: (stop: MetroStop) => string) {
  let group = Math.max(-1, ...stops.map(s => s.interchange ?? -1)) + 1
  for (const line of lines) for (const other of lines.slice(line.id + 1)) {
    for (const at of trackCrossings(line, other)) {
      const first = crossingStop(terrain, lines, stops, line, at, other.id)
      const second = crossingStop(terrain, lines, stops, other, at, line.id, first.stop)
      const a = first.stop, b = second.stop
      const connected = (stop: MetroStop, line: number) => stop.interchange !== undefined &&
        stops.some(s => s.interchange === stop.interchange && s.line === line)
      if (connected(a, b.line) || connected(b, a.line)) continue
      addStation(line, stops, first)
      addStation(other, stops, second)
      if (second.direct) {
        a.platformStair = b.id
        b.platformStair = a.id
      }
      const id = a.interchange ?? b.interchange ?? group++
      const members = stops.filter(s => s === a || s === b || s.interchange !== undefined &&
        (s.interchange === a.interchange || s.interchange === b.interchange))
      const owner = members.find(s => s.hub) ?? members.find(s => s.sharedEntrance === undefined) ?? members[0]
      const title = owner.name || name(owner)
      for (const stop of members) {
        stop.transfer = true
        stop.interchange = id
        stop.name = title
      }
    }
  }
  for (const line of lines) settleCrossingPlatforms(line, stops.filter(s => s.line === line.id), true)
}
