import type { Session } from '../game/session'
import { ROOM_SIZE } from '../multiplayer/protocol'
import { chartDistance, courseLabel, islandPosition, reachOf } from '../world/sea-chart'
import type { ChartIsland, ChartPoint, Destination, Island, IslandLocation, SeaChart, TravelDestination } from '../world/sea-chart'
import { biomeName } from '../world/biomes'
import { button, by, el } from './elements'
import { flightBoard } from './flight-board'
import { SeaChartMap } from './sea-chart-map'

export class Harbor {
  private readonly list = by('harbor-islands')
  private readonly status = by('harbor-status')
  private readonly origin = by('harbor-origin')
  private readonly direction = by('dock-arrow')
  private readonly label = by('dock-label')
  private readonly guide = by('dock-guide')
  private readonly phase = by('sailing-phase')
  private readonly name = by('sailing-name')
  private readonly progress = by<HTMLProgressElement>('sailing-progress')
  private readonly skip = by<HTMLButtonElement>('sailing-skip')
  private readonly explore = by<HTMLButtonElement>('harbor-explore')
  private readonly mapView = new SeaChartMap(course => this.chooseCourse(course))
  private readonly coordinates = by('harbor-coordinates')
  private chart?: SeaChart
  private liner = false
  private rocket = false
  private lunar = false
  private course?: number

  constructor(private readonly sail: (destination: TravelDestination, origin?: ChartPoint) => void, close: () => void, skip: () => void) {
    by('close-harbor').addEventListener('click', close)
    this.skip.addEventListener('click', skip)
    this.explore.addEventListener('click', () => {
      if (this.chart && this.course !== undefined) this.sail(this.voyageTo({ explore: this.course }), islandPosition(this.chart.origin.location))
    })
  }

  open(session: Session, vessel: 'boat' | 'liner' | 'rocket') {
    this.liner = vessel === 'liner'
    this.rocket = vessel === 'rocket'
    this.lunar = Boolean(session.world.terrain.moon)
    by('harbor').classList.toggle('flight-board', this.rocket)
    by('sailing').classList.toggle('space-flight', this.rocket)
    by('harbor-title').textContent = this.rocket ? this.lunar ? 'Rückflug' : 'Mondflug' : 'Weltkarte'
    by('harbor-routes-title').textContent = this.rocket ? this.lunar ? 'Verbundene Inseln' : 'Flugziel' : 'Direkte Routen'
    const site = this.lunar ? 'Raumstation' : this.rocket ? 'Raketenstation' : this.liner ? 'Kommandobrücke' : 'Bootssteg'
    this.origin.textContent = `${site} · ${session.name} · ${biomeName(session.world.terrain.worldBiome)}`
    this.list.replaceChildren()
    this.status.textContent = this.rocket ? 'Flugplan wird geladen …' : 'Inselkarte wird geladen …'
    this.skip.textContent = `${this.rocket ? 'Flug' : 'Überfahrt'} überspringen · Leertaste`
    this.chart = undefined
    this.course = undefined
    this.explore.disabled = true
    this.explore.textContent = 'Erkunden'
    this.mapView.hide()
    this.coordinates.hidden = true
  }

  flights(routes: Island[]) {
    flightBoard(this.list, this.status, routes, this.lunar, destination => this.sail(destination))
  }

  destinations(chart: SeaChart, online = true) {
    this.chart = chart
    const origin = islandPosition(chart.origin.location)
    const [east, south] = origin
    const distance = (location: IslandLocation) => Math.round(chartDistance(origin, islandPosition(location)))
    const sorted = [...chart.routes].sort((a, b) => distance(a.location) - distance(b.location))
    const reach = reachOf(this.liner)
    this.coordinates.textContent = `Kartenposition ${east} / ${south} m · Reichweite ${reach.range} m${this.liner ? ' · Dampfer' : ''}`
    this.coordinates.hidden = false
    this.mapView.reset(origin, chart.origin.name, reach)
    for (const island of sorted) {
      const full = online && island.count >= ROOM_SIZE
      this.mapView.destination(islandPosition(island.location), island.name, full ? `${island.name} ist auf der Karte als belegt markiert` :
        `Auf der Karte nach ${island.name} ablegen`, () => this.sailTo(island, origin), full)
    }
    this.drawNetwork(chart)
    this.mapView.show()
    this.chooseCourse()
    this.list.replaceChildren(...sorted.map(island => {
      const full = online && island.count >= ROOM_SIZE
      const item = el('li', 'island-destination')
      const info = el('div')
      const biome = island.biome ? ` · ${biomeName(island.biome)}` : ''
      const occupancy = online ? ` · ${island.count}/${ROOM_SIZE}` : ''
      info.append(el('strong', '', island.name),
        el('small', '', `${distance(island.location)} m${biome} · ${island.mode === 'collect' ? 'Survival' : 'Freies Bauen'}${occupancy}`))
      const action = button(full ? 'Belegt' : 'Ablegen', () => this.sailTo(island, origin))
      action.disabled = full
      action.setAttribute('aria-label', full ? `${island.name} ist voll` : `Nach ${island.name} ablegen`)
      item.append(info, action)
      return item
    }))
  }

  private drawNetwork(chart: SeaChart) {
    const islands = new Map(chart.network.islands.map(island => [island.code, island]))
    const nearby = new Set([chart.origin.code, ...chart.routes.map(island => island.code)])
    for (const island of islands.values()) {
      if (!nearby.has(island.code)) this.mapView.distant(islandPosition(island.location), island.name)
    }
    for (const [from, to] of chart.network.links) {
      if (from === chart.origin.code || to === chart.origin.code) continue
      const start = islands.get(from)
      const end = islands.get(to)
      if (start && end) this.mapView.link(islandPosition(start.location), islandPosition(end.location))
    }
  }

  private sailTo(island: ChartIsland, origin: ChartPoint) {
    this.sail(this.voyageTo({ code: island.code, name: island.name, location: island.location }), origin)
  }

  private voyageTo(destination: Destination): Destination {
    return this.liner ? { ...destination, liner: true } : destination
  }

  private chooseCourse(course?: number) {
    if (!this.chart) return
    this.course = course
    this.mapView.selectCourse(course)
    const direction = course === undefined ? undefined : courseLabel(course)
    this.explore.textContent = direction ? `Nach ${direction} erkunden` : 'Erkunden'
    this.explore.disabled = !direction
    this.status.textContent = direction ? `Kurs ${course}° · ${direction}. ${this.liner ?
      'Der Dampfer läuft auf diesem Kurs sicher einen neuen Hafen an.' : 'Die markierte Fläche wird abgesucht.'}` :
      this.liner ? 'Klicke aufs Meer, um dem Dampfer einen Kurs zu geben. Er erreicht jedes Ziel.' :
        'Klicke aufs Meer, um Kurs und Suchstreifen zu wählen.'
  }

  unavailable() {
    this.status.textContent = this.rocket ? 'Der Flugplan ist gerade nicht erreichbar. Öffne die Station erneut.' :
      'Die Inselkarte ist gerade nicht erreichbar. Öffne den Anleger erneut, um es noch einmal zu versuchen.'
  }

  voyage(name: string, phase: string, progress: number, skipping = false) {
    if (this.phase.textContent !== phase) this.phase.textContent = phase
    if (this.name.textContent !== name) this.name.textContent = name
    this.progress.value = progress
    this.skip.disabled = skipping
  }

  /** Guide the pilot back to the central station or the sailor to the nearest transport. */
  compass(session: Session, atHelm = false) {
    this.guide.hidden = false
    const { position, yaw } = session.player.pose
    const { dock } = session.world
    const { station } = dock
    const launch = station?.atLanding(position)
    const near = launch || atHelm || dock.atLanding(position)
    this.direction.hidden = near
    if (!near) {
      const [x, , z] = dock.position
      const dx = x - position[0]
      const dz = z - position[2]
      this.direction.style.transform = `rotate(${yaw - Math.atan2(-dx, -dz)}rad)`
      const target = station?.lunar ? 'Raumstation' : 'Bootssteg'
      this.label.textContent = `${target} · ${Math.max(1, Math.round(Math.hypot(dx, dz)))} m`
    } else if (launch) this.label.textContent = station?.lunar ? 'T · Rückflug wählen' : 'T · Mondflug wählen'
    else if (atHelm) this.label.textContent = 'T · Kurs des Dampfers setzen'
    else this.label.textContent = station ? 'T · Weltkarte · Rakete am Seitensteg' : 'T · Weltkarte öffnen'
  }
}
