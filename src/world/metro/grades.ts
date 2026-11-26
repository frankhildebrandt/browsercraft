import type { MetroCrossing, MetroLine, MetroRise, MetroStop, RailPoint } from './network'

export const CROSSING_SEPARATION = 14
const STATION_CLEARANCE = 30
const RAMP = 132

export const distanceTo = ([l, t, r, b]: MetroCrossing, x: number, z: number) => Math.max(0, l - x, x - r, t - z, z - b)
export const METRO_RAMP_RUN = 4
const heightAt = ({ area, height }: MetroRise, x: number, z: number) => height - distanceTo(area, x, z) / METRO_RAMP_RUN

export function railHeight(line: MetroLine, x: number, z: number) {
  let nearest = Infinity
  for (const crossing of line.crossings ?? []) nearest = Math.min(nearest, distanceTo(crossing, x, z))
  let height = line.height - Math.max(0, 1 - nearest / RAMP) * line.id * CROSSING_SEPARATION
  for (const mountain of line.mountain ?? []) height = Math.max(height, heightAt(mountain, x, z))
  for (const station of line.surfaceStations ?? []) height = Math.max(height, heightAt(station, x, z))
  return line.surface ? Math.max(height, heightAt(line.surface, x, z)) : height
}

function segments(line: MetroLine) {
  return [line.track, line.reverse?.track ?? []].flatMap(track => track.slice(1).map(([x, z], i) => {
    const [ox, oz] = track[i]
    return [Math.min(x, ox), Math.min(z, oz), Math.max(x, ox), Math.max(z, oz)] as MetroCrossing
  }))
}

export function setCrossingGrades(line: MetroLine, before: readonly MetroLine[], stations: readonly MetroStop[], parallel = false) {
  const boxes: MetroCrossing[] = []
  for (const earlier of before.flatMap(segments)) for (const [l, t, r, b] of segments(line)) {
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
  // Both tracks and their whole platform stay level while a train is stopped.
  for (const stop of stations) {
    const [x, , z] = stop.rail
    const [rx, , rz] = stop.oppositeRail ?? stop.rail
    if (Math.min(railHeight(line, x, z), railHeight(line, rx, rz)) === line.height) continue
    boxes.push([Math.min(x, rx) - 16, Math.min(z, rz) - 16, Math.max(x, rx) + 16, Math.max(z, rz) + 16])
    const y = line.height - line.id * CROSSING_SEPARATION
    stop.rail[1] = y
    if (stop.oppositeRail) stop.oppositeRail[1] = y
    stop.platform[1] = y + 1
  }
}

export function openAir(line: MetroLine, x: number, z: number) {
  return (!!line.surface && distanceTo(line.surface.area, x, z) === 0) ||
    (line.surfaceStations?.some(station => distanceTo(station.area, x, z) === 0) ?? false)
}

export function gradedSegments(line: MetroLine, from: RailPoint, to: RailPoint) {
  if (!line.crossings && !line.surface && !line.mountain && !line.surfaceStations) return [{ from, to, y: line.height, exposed: false }]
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
