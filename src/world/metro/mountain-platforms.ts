import type { Terrain } from '../terrain'
import { METRO_COVERAGE_GENERATOR_VERSION } from '../grid'
import { distanceTo, METRO_RAMP_RUN } from './grades'
import type { MetroCrossing, MetroLine, MetroStop, RailPoint } from './network'
import { railMode } from './open-rail-mode'

const cover = 12
const platformRadius = 21
const routes = (line: MetroLine) => [line.track, ...(line.reverse ? [line.reverse.track] : [])]

function closestPoint(from: RailPoint, to: RailPoint, x: number, z: number): RailPoint {
  const clamp = (value: number, a: number, b: number) => Math.max(Math.min(a, b), Math.min(Math.max(a, b), value))
  return [clamp(x, from[0], to[0]), clamp(z, from[1], to[1])]
}

/** Raise highland platforms where their approaches can stay below dry rock at a usable grade. */
export function raiseMountainPlatforms(terrain: Terrain, lines: MetroLine[], stops: readonly MetroStop[], seed: number) {
  for (const stop of stops) {
    if (stop.hub || stop.transfer || stop.surface || !stop.oppositeRail ||
      (terrain.version >= METRO_COVERAGE_GENERATOR_VERSION && (stop.straightStairs || railMode(seed, stop.line) !== 'underground'))) continue
    const line = lines[stop.line], [x, y, z] = stop.rail, [rx, , rz] = stop.oppositeRail
    if (stop.entrance[1] - y < 38) continue
    const area: MetroCrossing = [Math.min(x, rx) - platformRadius, Math.min(z, rz) - platformRadius,
      Math.max(x, rx) + platformRadius, Math.max(z, rz) + platformRadius]
    let height = stop.entrance[1] - 21
    const alongX = stop.axis === 0
    const lower = (px: number, pz: number, roof: number) => {
      height = Math.min(height, Math.floor(roof + distanceTo(area, px, pz) / METRO_RAMP_RUN))
    }
    for (const u of [-18, 0, 18]) for (const [cx, , cz] of [stop.rail, stop.platform, stop.oppositeRail]) {
      lower(cx + (alongX ? u : 0), cz + (alongX ? 0 : u),
        terrain.surface(Math.floor(cx) + (alongX ? u : 0), Math.floor(cz) + (alongX ? 0 : u)) - cover)
    }
    for (const other of stops) if (other !== stop && other.line === stop.line) {
      for (const [px, py, pz] of [other.rail, other.oppositeRail ?? other.rail]) {
        const reach = Math.max(0, distanceTo(area, px, pz) - platformRadius)
        height = Math.min(height, Math.floor((other.surface ? line.height : py) + reach / METRO_RAMP_RUN))
      }
    }
    for (const other of lines) if (other !== line && height > y + 7) for (const path of routes(other)) {
      for (let i = 1; i < path.length; i++) {
        const [px, pz] = closestPoint(path[i - 1], path[i], stop.platform[0], stop.platform[2])
        const influence = Math.max(0, distanceTo(area, px, pz) - 16)
        height = Math.min(height, Math.floor(y + influence / METRO_RAMP_RUN))
      }
    }
    for (const path of routes(line)) for (let i = 1; i < path.length && height > y + 7; i++) {
      const from = path[i - 1], to = path[i]
      const [px, pz] = closestPoint(from, to, stop.platform[0], stop.platform[2])
      const reach = (height - y) * METRO_RAMP_RUN
      if (distanceTo(area, px, pz) > reach + 18) continue
      const axis = from[0] === to[0] ? 1 : 0
      const center = axis === 0 ? px : pz
      const lo = Math.max(Math.min(from[axis], to[axis]), Math.floor(center - reach - 60))
      const hi = Math.min(Math.max(from[axis], to[axis]), Math.ceil(center + reach + 60))
      for (let along = lo; along <= hi; along += 8) {
        const [tx, tz] = axis === 0 ? [along, from[1]] : [from[0], along]
        if (distanceTo(area, tx, tz) > (height - y) * METRO_RAMP_RUN + 4) continue
        const surface = terrain.surface(tx, tz)
        lower(tx, tz, surface <= terrain.waterlineAt(tx, tz) ? y : surface - cover)
      }
    }
    if (height < y + 8) continue
    ;(line.mountain ??= []).push({ area, height })
    stop.rail[1] = stop.oppositeRail[1] = height
    stop.platform[1] = height + 1
  }
}
