import { ISLAND_SEPARATION, SAILING_RANGE, SEARCH_END, SEARCH_HALF_WIDTH, SEARCH_START,
  cellKey, chartDistance, chartPosition, islandPosition, locationAt, pointOnCourse, validChartCell, validCourse } from './sea-chart'
import type { ChartCell, ChartPoint } from './sea-chart'
import type { ChartIsland, ChartNetwork, SeaChart } from './sea-chart'
import { allocateIslandName, islandNameKey } from './island-names'
import type { IslandBiome } from './biomes'

export const DISCOVERY_CHANCE = 65

export class IslandNetwork {
  private readonly islands = new Map<string, ChartIsland>()
  private readonly occupied = new Map<string, ChartIsland>()
  private readonly neighborhoods = new Map<string, ChartIsland[]>()
  private readonly names = new Set<string>()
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
  }

  has(code: string) { return this.islands.has(code) }

  setBiome(code: string, biome: IslandBiome) {
    const island = this.islands.get(code)
    if (island) island.biome = biome
  }

  chart(code: string, count: (code: string) => number): SeaChart | undefined {
    const origin = this.islands.get(code)
    if (!origin) return
    const withCount = (island: ChartIsland) => ({ ...island, count: count(island.code) })
    const routes = this.connections(origin).map(withCount)
    return { origin: withCount(origin), routes, network: this.connectedNetwork(origin, withCount) }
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
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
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

  canSail(from: string, to: string): boolean {
    const origin = this.islands.get(from)
    return Boolean(origin && this.connections(origin).some(island => island.code === to))
  }

  explore(from: string, course: number, roll: () => number, random = Math.random) {
    const origin = this.islands.get(from)
    if (!origin || !validCourse(course)) throw new Error('Der Erkundungskurs ist ungültig.')
    if (roll() >= DISCOVERY_CHANCE) throw new Error('Du hast diesmal keine neue Insel entdeckt.')
    const point = islandPosition(origin.location)
    for (let attempt = 0; attempt < 48; attempt++) {
      const distance = SEARCH_START + random() * (SEARCH_END - SEARCH_START)
      const offset = (random() * 2 - 1) * SEARCH_HALF_WIDTH
      const [x, z] = pointOnCourse(point, course, distance, offset)
      const position: ChartPoint = [Math.round(x), Math.round(z)]
      if (validChartCell(position) && !this.nearby(position, ISLAND_SEPARATION).length) return locationAt(position, from)
    }
    throw new Error('Auf dieser Fahrt wurde kein freier Platz im Suchstreifen gefunden.')
  }
}
