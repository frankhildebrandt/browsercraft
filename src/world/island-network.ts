import { ISLAND_SEPARATION, SAILING_RANGE, boatReach, linerReach,
  cellKey, chartDistance, chartPosition, islandPosition, locationAt, pointOnCourse, validChartCell, validCourse } from './sea-chart'
import type { ChartCell, ChartPoint, IslandLocation, SailingReach } from './sea-chart'
import type { ChartIsland, ChartNetwork, SeaChart } from './sea-chart'
import { allocateIslandName, islandNameKey } from './island-names'
import type { IslandBiome } from './biomes'

export const DISCOVERY_CHANCE = 65
const SEARCH_ATTEMPTS = 48

export class IslandNetwork {
  private readonly islands = new Map<string, ChartIsland>()
  private readonly occupied = new Map<string, ChartIsland>()
  private readonly neighborhoods = new Map<string, ChartIsland[]>()
  private readonly names = new Set<string>()
  private readonly linerLinks = new Map<string, Set<string>>()
  private nextRoot = 0

  get startCode() { return this.occupied.get(cellKey(chartPosition([0, 0])))?.code ?? this.islands.keys().next().value }

  constructor(existing: readonly ChartIsland[] = []) {
    for (const island of existing) this.add(island)
  }

  allocateName(preferred?: string) { return allocateIslandName(this.names, preferred) }

  root(): ChartCell {
    // Place independent starting islands in alternating directions along the chart's equator.
    for (;;) {
      const index = this.nextRoot++
      const cell: ChartCell = [index ? Math.ceil(index / 2) * (index % 2 ? 4 : -4) : 0, 0]
      if (!validChartCell(cell)) throw new Error('Für diese Startinsel ist kein Kartenplatz verfügbar.')
      const point = chartPosition(cell)
      if (!this.nearby(point, ISLAND_SEPARATION).length) return cell
    }
  }

  add(island: ChartIsland) {
    const point = islandPosition(island.location)
    const key = cellKey(point)
    const name = islandNameKey(island.name)
    if (this.islands.has(island.code) || this.occupied.has(key)) {
      throw new Error('Der Kartenplatz einer Insel ist doppelt belegt.')
    }
    if (this.names.has(name)) throw new Error('Der Inselname ist bereits vergeben.')
    this.islands.set(island.code, island)
    this.occupied.set(key, island)
    const bucket = cellKey(this.bucket(point))
    if (!this.neighborhoods.has(bucket)) this.neighborhoods.set(bucket, [])
    this.neighborhoods.get(bucket)!.push(island)
    this.names.add(name)
    const { liner, parent } = island.location
    if (liner && parent) this.linkLinerPorts(island.code, parent)
  }

  /** A liner port stays linked to the port it was discovered from, however far the search carried her. */
  private linkLinerPorts(a: string, b: string) {
    for (const [from, to] of [[a, b], [b, a]]) {
      if (!this.linerLinks.has(from)) this.linerLinks.set(from, new Set())
      this.linerLinks.get(from)!.add(to)
    }
  }

  isLinerPort(code: string) { return Boolean(this.islands.get(code)?.location.liner) }

  /** Chart an island as a liner port once a liner is known to lie there. */
  openLinerPort(code: string) {
    const island = this.islands.get(code)
    if (island) island.location = { ...island.location, liner: true }
  }

  has(code: string) { return this.islands.has(code) }

  setBiome(code: string, biome: IslandBiome) {
    const island = this.islands.get(code)
    if (island) island.biome = biome
  }

  /** The routes of the rowing boat, or with `liner` the liner ports in reach of the ocean liner. */
  chart(code: string, count: (code: string) => number, liner = false): SeaChart | undefined {
    const origin = this.islands.get(code)
    if (!origin) return
    const withCount = (island: ChartIsland) => ({ ...island, count: count(island.code) })
    const routes = (liner ? this.linerRoutes(origin) : this.connections(origin)).map(withCount)
    return { origin: withCount(origin), routes, network: this.connectedNetwork(origin, withCount) }
  }

  private linerRoutes(origin: ChartIsland): ChartIsland[] {
    const ports = new Set(this.nearby(islandPosition(origin.location), linerReach.range).filter(island => island.location.liner))
    for (const code of this.linerLinks.get(origin.code) ?? []) {
      const port = this.islands.get(code)
      if (port?.location.liner) ports.add(port)
    }
    ports.delete(origin)
    return [...ports]
  }

  private connections(origin: ChartIsland): ChartIsland[] {
    return this.nearby(islandPosition(origin.location), SAILING_RANGE).filter(island => island.code !== origin.code)
  }

  private bucket([x, z]: ChartPoint): ChartCell {
    return [Math.floor(x / SAILING_RANGE), Math.floor(z / SAILING_RANGE)]
  }

  private nearby(point: ChartPoint, range: number): ChartIsland[] {
    const result: ChartIsland[] = []
    const [x, z] = this.bucket(point)
    const reach = Math.ceil(range / SAILING_RANGE)
    for (let dz = -reach; dz <= reach; dz++) {
      for (let dx = -reach; dx <= reach; dx++) {
        for (const island of this.neighborhoods.get(cellKey([x + dx, z + dz])) ?? []) {
          if (chartDistance(point, islandPosition(island.location)) <= range) result.push(island)
        }
      }
    }
    return result
  }

  private connectedNetwork(origin: ChartIsland, withCount: (island: ChartIsland) => ChartIsland): ChartNetwork {
    const islands = [origin]
    const visited = new Set([origin.code])
    const links: ChartNetwork['links'] = []
    for (const island of islands) {
      for (const neighbor of this.connections(island)) {
        if (island.code < neighbor.code) links.push([island.code, neighbor.code])
        if (visited.has(neighbor.code)) continue
        visited.add(neighbor.code)
        islands.push(neighbor)
      }
    }
    return { islands: islands.map(withCount), links }
  }

  canSail(from: string, to: string, liner = false): boolean {
    const origin = this.islands.get(from)
    return Boolean(origin && (liner ? this.linerRoutes(origin) : this.connections(origin)).some(island => island.code === to))
  }

  explore(from: string, course: number, roll: () => number, random = Math.random) {
    const origin = this.courseOrigin(from, course)
    if (roll() >= DISCOVERY_CHANCE) throw new Error('Du hast diesmal keine neue Insel entdeckt.')
    const found = this.search(origin, course, boatReach, random)
    if (!found) throw new Error('Auf dieser Fahrt wurde kein freier Platz im Suchstreifen gefunden.')
    return locationAt(found, from)
  }

  /**
   * The liner always makes a new port. When her search strip is charted full she steams on along the course until
   * the sea is free, and the link to her home port keeps that island in reach.
   */
  exploreByLiner(from: string, course: number, random = Math.random): IslandLocation {
    const origin = this.courseOrigin(from, course)
    const found = this.search(origin, course, linerReach, random) ?? this.beyond(origin, course, linerReach.searchEnd)
    return { ...locationAt(found, from), liner: true }
  }

  private courseOrigin(from: string, course: number): ChartPoint {
    const origin = this.islands.get(from)
    if (!origin || !validCourse(course)) throw new Error('Der Erkundungskurs ist ungültig.')
    return islandPosition(origin.location)
  }

  private free(position: ChartPoint) {
    return validChartCell(position) && !this.nearby(position, ISLAND_SEPARATION).length
  }

  private search(origin: ChartPoint, course: number, reach: SailingReach, random: () => number): ChartPoint | undefined {
    for (let attempt = 0; attempt < SEARCH_ATTEMPTS; attempt++) {
      const distance = reach.searchStart + random() * (reach.searchEnd - reach.searchStart)
      const offset = (random() * 2 - 1) * reach.searchHalfWidth
      const [x, z] = pointOnCourse(origin, course, distance, offset)
      const position: ChartPoint = [Math.round(x), Math.round(z)]
      if (this.free(position)) return position
    }
  }

  private beyond(origin: ChartPoint, course: number, start: number): ChartPoint {
    for (let distance = start; ; distance += ISLAND_SEPARATION) {
      const [x, z] = pointOnCourse(origin, course, distance)
      const position: ChartPoint = [Math.round(x), Math.round(z)]
      if (this.free(position)) return position
      if (!validChartCell(position)) throw new Error('Auf diesem Kurs endet die Seekarte.')
    }
  }
}
