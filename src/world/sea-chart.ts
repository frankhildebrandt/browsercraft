import { hashAt } from './noise'
import type { WorldBiome } from './biomes'
import type { Mode } from '../game/session'

export { chartDistance, courseFrom, pointOnCourse } from 'slop3.js/navigation/course'

export type ChartCell = [number, number]
export type ChartPoint = [number, number]
/** `liner` marks an island with an ocean liner berth, the only kind of port a liner can call at. */
export interface IslandLocation { cell: ChartCell; position?: ChartPoint; parent?: string; liner?: true; moon?: string }
export interface Island {
  code: string
  name: string
  mode: Mode
  count: number
  location?: IslandLocation
  biome?: WorldBiome
}
export type ChartIsland = Island & { location: IslandLocation }
export interface ChartNetwork { islands: ChartIsland[]; links: [string, string][] }
export interface SeaChart { origin: ChartIsland; routes: ChartIsland[]; network: ChartNetwork }
/** A destination marked `liner` is reached aboard the ocean liner instead of the rowing boat. */
export type Destination = ({ code: string; name: string; location: IslandLocation } | { explore: number }) & { liner?: true }

/** The first flight from a pad discovers its destination on the server. */
export type FlightDestination = { rocket: true; code?: string; name?: string }
export type TravelDestination = Destination | FlightDestination

export const ISLAND_NAME_LIMIT = 42
export const validIslandName = (name: unknown): name is string =>
  typeof name === 'string' && name.length <= ISLAND_NAME_LIMIT && Boolean(name.trim()) && !/[\u0000-\u001f\u007f]/u.test(name)

const SPACING = 540
export const SAILING_RANGE = 660
export const ISLAND_SEPARATION = 300
export const SEARCH_START = 330
export const SEARCH_END = 610
export const SEARCH_HALF_WIDTH = 220

/** How far a vessel sails to a charted island, and the strip of sea it searches on an exploration course. */
export interface SailingReach { range: number; searchStart: number; searchEnd: number; searchHalfWidth: number }
export const boatReach: SailingReach = {
  range: SAILING_RANGE, searchStart: SEARCH_START, searchEnd: SEARCH_END, searchHalfWidth: SEARCH_HALF_WIDTH,
}
/** The liner searches beyond every rowing route and still keeps the far corners of her strip in range. */
export const linerReach: SailingReach = { range: 2400, searchStart: 1200, searchEnd: 2300, searchHalfWidth: 420 }
export const reachOf = (liner = false) => liner ? linerReach : boatReach

export function validChartCell(value: unknown): value is ChartCell {
  return Array.isArray(value) && value.length === 2 &&
    value.every(n => Number.isSafeInteger(n) && Math.abs(n) < 10 ** 12)
}

export const cellKey = ([q, r]: ChartCell) => `${q},${r}`

export const validCourse = (course: unknown): course is number =>
  typeof course === 'number' && Number.isInteger(course) && course >= 0 && course < 360

/** Keep the original chart coordinates for islands saved before free discovery. */
export function chartPosition([q, r]: ChartCell): [number, number] {
  const offset = (axis: number) => (hashAt(q, axis, r, 1729) - .5) * 86
  return [Math.round((q + r * .5) * SPACING + offset(0)), Math.round(r * SPACING * Math.sqrt(3) / 2 + offset(1))]
}

export const islandPosition = (location: IslandLocation): ChartPoint => location.position ?? chartPosition(location.cell)

export function locationAt(position: ChartPoint, parent: string): IslandLocation {
  const [east, south] = position
  const r = Math.round(south / (SPACING * Math.sqrt(3) / 2))
  return { cell: [Math.round(east / SPACING - r * .5), r], position, parent }
}

const compassPoints = ['Norden', 'Nordosten', 'Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten'] as const
export const courseLabel = (course: number) => compassPoints[Math.round(course / 45) % compassPoints.length]
