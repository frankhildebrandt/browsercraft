import { Neighborhood } from 'slop3.js/navigation/neighbors'
import { ISLAND_SEPARATION, SAILING_RANGE, boatReach, linerReach,
  cellKey, chartPosition, islandPosition, locationAt, pointOnCourse, validChartCell, validCourse } from './sea-chart'
import type { ChartCell, ChartPoint, IslandLocation, SailingReach } from './sea-chart'
import type { ChartIsland, ChartNetwork, SeaChart } from './sea-chart'
import { allocateIslandName, islandNameKey } from './island-names'
import type { IslandBiome } from './biomes'
import { isMoonBiome } from './moon/biomes'

export const DISCOVERY_CHANCE = 65
const SEARCH_ATTEMPTS = 48
const KNOWN_MOON_CHANCE = .45

interface FlightDiscovery {
  random?: () => number
  available?: (code: string) => boolean
}

export class IslandNetwork {
  private readonly islands = new Map<string, ChartIsland>()
  private readonly moons = new Map<string, ChartIsland>()
  private readonly occupied = new Map<string, ChartIsland>()
  private readonly neighborhoods = new Neighborhood<ChartIsland>(SAILING_RANGE)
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
    const moon = isMoonBiome(island.biome)
    if (this.has(island.code) || (!moon && this.occupied.has(key))) {
      throw new Error('Der Kartenplatz einer Insel ist doppelt belegt.')
    }
    if (this.names.has(name)) throw new Error('Der Inselname ist bereits vergeben.')
    this.names.add(name)
    if (moon) {
      this.moons.set(island.code, island)
      return
    }
    this.islands.set(island.code, island)
    this.occupied.set(key, island)
    this.neighborhoods.add(point, island)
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

  has(code: string) { return this.islands.has(code) || this.moons.has(code) }

  /** Each island saves one edge. Read it backwards for the moon's return board. */
  flights(from: string, count: (code: string) => number) {
    const moon = this.moons.get(this.islands.get(from)?.location.moon ?? '')
    const routes = this.moons.has(from) ? [...this.islands.values()].filter(site => site.location.moon === from) :
      moon ? [moon] : []
    return routes.map(({ code, name, biome, mode }) => ({ code, name, biome, mode, count: count(code) }))
  }

  /** Only a first, untargeted launch can discover a moon. An orbit reserves no space on the sea chart. */
  flightTarget(from: string, to?: string, { random = Math.random, available }: FlightDiscovery = {}): { code: string } | { orbit: ChartCell } {
    const island = this.islands.get(from)
    if (island) {
      const { moon, cell } = island.location
      if (moon && this.moons.has(moon) && (!to || to === moon)) return { code: moon }
      if (!moon && !to) {
        if (this.moons.size && random() < KNOWN_MOON_CHANCE) {
          const known = [...this.moons.keys()].filter(code => !available || available(code))
          if (known.length) return { code: known[Math.floor(random() * known.length)] }
        }
        return { orbit: cell }
      }
    } else if (this.moons.has(from) && to && this.islands.get(to)?.location.moon === from) return { code: to }
    throw new Error('Zu diesem Ziel ist keine Flugverbindung bekannt.')
  }

  linkMoon(code: string, moon: string) {
    const island = this.islands.get(code)
    if (!island || !this.moons.has(moon) || island.location.moon && island.location.moon !== moon) {
      throw new Error('Diese Flugverbindung ist nicht möglich.')
    }
    island.location = { ...island.location, moon }
  }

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

  private nearby(point: ChartPoint, range: number) {
    return this.neighborhoods.nearby(point, range)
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
