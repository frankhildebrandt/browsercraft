import { hashAt } from './noise'
import type { IslandBiome } from './biomes'
import type { Mode } from '../game/session'

export type ChartCell = [number, number]
export type ChartPoint = [number, number]
export interface IslandLocation { cell: ChartCell; position?: ChartPoint; parent?: string }
export interface Island {
  code: string
  name: string
  mode: Mode
  count: number
  location?: IslandLocation
  biome?: IslandBiome
}
export type ChartIsland = Island & { location: IslandLocation }
export interface ChartNetwork { islands: ChartIsland[]; links: [string, string][] }
export interface SeaChart { origin: ChartIsland; routes: ChartIsland[]; network: ChartNetwork }
export type Destination = { code: string; name: string; location: IslandLocation } | { explore: number }

export const ISLAND_NAME_LIMIT = 42
export const validIslandName = (name: unknown): name is string =>
  typeof name === 'string' && name.length <= ISLAND_NAME_LIMIT && Boolean(name.trim()) && !/[\u0000-\u001f\u007f]/u.test(name)

const SPACING = 540
export const SAILING_RANGE = 660
export const ISLAND_SEPARATION = 300
export const SEARCH_START = 330
export const SEARCH_END = 610
export const SEARCH_HALF_WIDTH = 220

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

export function chartDistance([x, z]: ChartPoint, [destinationX, destinationZ]: ChartPoint) {
  return Math.hypot(destinationX - x, destinationZ - z)
}

export function locationAt(position: ChartPoint, parent: string): IslandLocation {
  const [east, south] = position
  const r = Math.round(south / (SPACING * Math.sqrt(3) / 2))
  return { cell: [Math.round(east / SPACING - r * .5), r], position, parent }
}

const compassPoints = ['Norden', 'Nordosten', 'Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten'] as const
export const courseLabel = (course: number) => compassPoints[Math.round(course / 45) % compassPoints.length]

export function courseFrom([east, south]: ChartPoint) {
  return (Math.round(Math.atan2(east, -south) * 180 / Math.PI) + 360) % 360
}

export function pointOnCourse([x, z]: ChartPoint, course: number, distance: number, sideways = 0): ChartPoint {
  const radians = course * Math.PI / 180
  const east = Math.sin(radians), north = Math.cos(radians)
  return [x + east * distance + north * sideways, z - north * distance + east * sideways]
}
