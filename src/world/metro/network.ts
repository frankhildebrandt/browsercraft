import type { Vec3 } from '../grid'
import type { TrailCell } from '../graded-trail'

export type RailPoint = [number, number]

export interface MetroStop {
  id: number
  line: number
  name: string
  hub: boolean
  rail: Vec3
  oppositeRail?: Vec3
  transfer?: true
  interchange?: number
  transferLevel?: number
  /** The stop with the public entrance, or an interchange served only by train. */
  sharedEntrance?: number | 'underground'
  /** Partner served directly by the staircase between two perpendicular island platforms. */
  platformStair?: number
  /** Turns immediately beyond the threshold, shown on the back of the stair sign. */
  passageExits?: MetroPassageTurn['exits']
  enclosedStairs?: true
  straightStairs?: true
  wide?: true
  trail?: string
  trailApproach?: number
  sharedPlatform?: 'primary' | 'returning'
  surface?: true
  viaduct?: true
  dockAccess?: Vec3
  dockPosts?: number[]
  platform: Vec3
  entrance: Vec3
  shaft: Vec3
  axis: 0 | 1
  side: -1 | 1
  style: number
}

export type MetroVisit = { id: number; point: number; returning?: true }
export type MetroCrossing = [minX: number, minZ: number, maxX: number, maxZ: number]
export interface MetroRise { area: MetroCrossing; height: number }
export interface MetroRailProfile {
  from: RailPoint
  to: RailPoint
  heights: number[]
  authoritative?: true
  /** Inclusive distances from the segment start with sky above the track. */
  daylight: [number, number][]
}

export interface MetroLine {
  id: number
  name: string
  style: number
  height: number
  track: RailPoint[]
  stops: MetroVisit[]
  reverse?: { track: RailPoint[]; stops: MetroVisit[] }
  crossings?: MetroCrossing[]
  transferRises?: MetroRise[]
  surface?: MetroRise
  surfaceStations?: MetroRise[]
  profile?: MetroRailProfile[]
  mountain?: MetroRise[]
  ridgeTunnel?: MetroRise
  threeWagons?: true
  kind?: 'north-south' | 'east-west' | 'ring' | 'islands'
}

export type MetroDockCell = TrailCell & { reused?: true }
export interface MetroPassageTurn {
  at: Vec3
  facing: RailPoint
  exits: { line: number; turn: number }[]
}
export interface MetroNetwork {
  lines: MetroLine[]
  stops: MetroStop[]
  dockPath?: MetroDockCell[]
  passageTurns?: MetroPassageTurn[]
}

export type MetroAction = { type: 'metro-lift'; stop: number; exit: boolean } |
  { type: 'metro-board'; stop: number } | { type: 'metro-exit'; look?: { yaw: number; pitch: number } }
export interface MetroRide { line: number; car: number; seat: number; wagon?: number }

export const WAGON_LENGTHS = [3.16, 3.45, 2.93, 2.65] as const
export const WAGON_HALF_WIDTH = 1.32
export const metroWagons = (line: MetroLine) => line.threeWagons ? [-1, 0, 1] as const : [0] as const
export const metroWagonGap = (style: number) => WAGON_LENGTHS[style] * 2 + .4
export const WIDE_METRO_TRACKS = 16
export const REGIONAL_METRO_HEIGHT = 12
export const WIDE_METRO_SHAFT = 6
export const METRO_SHAFT_SHIFT = 7
export const WIDE_METRO_PLATFORM_END = 17
export const SURFACE_PLATFORM_END = WIDE_METRO_PLATFORM_END + 3
export const VIADUCT_PIER_ROWS = [-12, 0, 12] as const
export const VIADUCT_PIER_SIDES = [4, WIDE_METRO_TRACKS - 4] as const

export function surfaceStationCell(stop: Pick<MetroStop, 'axis' | 'side' | 'rail'>, along: number, y: number, across: number): Vec3 {
  const x = Math.floor(stop.rail[0]), z = Math.floor(stop.rail[2])
  return stop.axis === 0 ? [x + along, y, z + stop.side * across] : [x + stop.side * across, y, z + along]
}

/** Convert a station's local platform or approach footprint to an axis-aligned world rectangle. */
export function stationFootprint(stop: Pick<MetroStop, 'axis' | 'side' | 'rail'>, start = -SURFACE_PLATFORM_END,
  end = SURFACE_PLATFORM_END, left = -4, right = WIDE_METRO_TRACKS + 4): MetroCrossing {
  const [x, , z] = surfaceStationCell(stop, start, 0, left)
  const [tx, , tz] = surfaceStationCell(stop, end, 0, right)
  return [Math.min(x, tx), Math.min(z, tz), Math.max(x, tx), Math.max(z, tz)]
}

export function atMetroAccess(a: Vec3, b: Vec3, radius = 4.5) {
  return Math.abs(a[1] - b[1]) <= 1.35 && (a[0] - b[0]) ** 2 + (a[2] - b[2]) ** 2 <= radius ** 2
}
