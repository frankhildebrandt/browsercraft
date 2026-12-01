import type { Vec3 } from '../../world/grid'
import type { MetroLine, MetroNetwork, MetroRise, RailPoint } from '../../world/metro/network'
import { railHeight } from '../../world/metro/grades'
import type { World } from '../../world/world'

/** An inclusive box of cells. */
export type CellBox = readonly [min: Vec3, max: Vec3]

/** Cells around stations and tracks kept clear of blasts, beyond the tunnels themselves. */
const STATION_MARGIN = 6
const TRACK_MARGIN = 3
const BELOW_RAIL = 3
const ABOVE_RAIL = 6

const inside = ([x, y, z]: Vec3, [min, max]: CellBox) =>
  x >= min[0] && x <= max[0] && y >= min[1] && y <= max[1] && z >= min[2] && z <= max[2]

/** The box around all cells of a station: platforms, rails, shaft and entrance. */
function stationBox(points: readonly Vec3[]): CellBox {
  const bound = (axis: number, pick: (...values: number[]) => number) => Math.floor(pick(...points.map(point => point[axis])))
  return [[bound(0, Math.min) - STATION_MARGIN, bound(1, Math.min) - BELOW_RAIL, bound(2, Math.min) - STATION_MARGIN],
    [bound(0, Math.max) + STATION_MARGIN, bound(1, Math.max) + ABOVE_RAIL, bound(2, Math.max) + STATION_MARGIN]]
}

/** Rail heights along the straight track from `a` to `b`: the line's own and those of rises it passes. */
function railHeights(line: MetroLine, [ax, az]: RailPoint, [bx, bz]: RailPoint) {
  const rises: readonly MetroRise[] = [...line.surface ? [line.surface] : [], ...line.surfaceStations ?? [], ...line.mountain ?? []]
  const crossed = rises.filter(({ area: [minX, minZ, maxX, maxZ] }) =>
    Math.max(ax, bx) >= minX && Math.min(ax, bx) <= maxX && Math.max(az, bz) >= minZ && Math.min(az, bz) <= maxZ)
  return [line.height, ...crossed.map(rise => rise.height)]
}

/** One box per straight track section of a line, both directions included. */
function trackBoxes(line: MetroLine): CellBox[] {
  if (line.profile) return line.profile.flatMap(({ from, to, heights }) => {
    const points = heights.map((_, i): Vec3 => {
      const t = i / (heights.length - 1)
      const x = from[0] + (to[0] - from[0]) * t, z = from[1] + (to[1] - from[1]) * t
      return [x, railHeight(line, x, z), z]
    })
    return points.slice(1).map(([x, y, z], i): CellBox => {
      const [px, py, pz] = points[i]
      return [[Math.min(x, px) - TRACK_MARGIN, Math.min(y, py) - BELOW_RAIL, Math.min(z, pz) - TRACK_MARGIN],
        [Math.max(x, px) + TRACK_MARGIN, Math.max(y, py) + ABOVE_RAIL, Math.max(z, pz) + TRACK_MARGIN]]
    })
  })
  return [line.track, line.reverse?.track ?? []].flatMap(track => track.slice(1).map((end, index): CellBox => {
    const start = track[index]
    const heights = railHeights(line, start, end)
    return [[Math.min(start[0], end[0]) - TRACK_MARGIN, Math.min(...heights) - BELOW_RAIL, Math.min(start[1], end[1]) - TRACK_MARGIN],
      [Math.max(start[0], end[0]) + TRACK_MARGIN, Math.max(...heights) + ABOVE_RAIL, Math.max(start[1], end[1]) + TRACK_MARGIN]]
  }))
}

/** Boxes around every station and track of a metro network that blasts must leave alone. */
export function metroShelters(network?: MetroNetwork): CellBox[] {
  if (!network) return []
  return [
    ...network.stops.map(stop => stationBox([stop.platform, stop.entrance, stop.shaft, stop.rail,
      ...stop.oppositeRail ? [stop.oppositeRail] : []])),
    ...network.lines.flatMap(trackBoxes),
  ]
}

/** Whether a blast must leave `cell` of `world` alone: the harbour around the dock and the metro are protected. */
export function blastShelter(world: World): (cell: Vec3) => boolean {
  const metro = metroShelters(world.terrain.metro?.network)
  return cell => {
    const [x, , z] = cell
    return world.dock.reserves(x, x, z, z) || metro.some(box => inside(cell, box))
  }
}
