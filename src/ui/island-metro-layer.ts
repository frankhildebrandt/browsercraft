import type { MetroNetwork, MetroStop } from '../world/metro/network'
import type { ChartPoint } from '../world/sea-chart'
import type { ChartViewport } from 'slop3.js/navigation/viewport'
import { button, by } from './elements'
import { metroLineColors, metroTransferLines } from './metro-wayfinding'

const INK = '#10232e'
const PIN_RADIUS = 11
const PIN_OFFSETS: ChartPoint[] = [[0, 0], [24, 0], [-24, 0], [0, -24], [0, 24], [24, -24], [-24, -24], [24, 24], [-24, 24]]

interface Marker { stop: MetroStop; platforms: MetroStop[]; pin: HTMLButtonElement }
interface Box { left: number; top: number; right: number; bottom: number }

function inView({ left, top, right, bottom }: Box, view: ChartViewport) {
  return left >= 0 && top >= 0 && right <= view.width && bottom <= view.height
}

function overlaps(a: Box, b: Box) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
}

export class IslandMetroLayer {
  private readonly pins = by('island-map-metro-stations')
  private readonly key = by('island-map-metro-key')
  private readonly legend = by('island-map-metro-lines')
  private readonly info = by('island-map-metro-info')
  private network?: MetroNetwork
  private markers: Marker[] = []
  private focused?: number
  private selected?: number

  constructor(private readonly redraw: () => void) {}

  load(network?: MetroNetwork) {
    if (!network?.lines.length) return
    this.network = network
    this.key.hidden = false
    this.legend.replaceChildren(...network.lines.map(line => {
      const name = `U${line.id + 1} ${line.name}`
      const entry = button(name, () => this.selectLine(line.id), 'chart-marker island-map-metro-line')
      entry.style.setProperty('--line-color', metroLineColors[line.id])
      entry.setAttribute('aria-pressed', 'false')
      return entry
    }))
    const stops = network.stops.filter(stop => typeof stop.sharedEntrance !== 'number')
      .sort((a, b) => Number(b.hub) - Number(a.hub) || a.line - b.line)
    this.markers = stops.map(stop => {
      const line = network.lines[stop.line]
      const platforms = [stop, ...network.stops.filter(other => other.sharedEntrance === stop.id)]
      const label = platforms.length > 1 ? '⇄' : `U${stop.line + 1}`
      const pin = button(label, () => this.selectStation(stop, platforms), 'chart-marker island-map-metro-station')
      pin.dataset.mapStation = ''
      pin.classList.toggle('metro-transfer', !!stop.transfer)
      pin.classList.toggle('metro-surface', !!stop.surface)
      pin.style.setProperty('--line-color', metroLineColors[stop.line])
      const transfers = metroTransferLines(stop, network.stops).map(id => `U${id + 1}`)
      const connections = transfers.length ? ` · Umstieg ${transfers.join(', ')}` : ''
      const internal = stop.sharedEntrance === 'underground'
      const location = internal ? ' · Kein Straßenzugang' : stop.surface ? ' · Oberirdisch' : ''
      pin.title = `${stop.name} · U${line.id + 1} ${line.name}${location}${connections}`
      const kind = internal ? 'Umsteigebahnhof' : stop.surface ? 'Oberirdischer Halt' : 'U-Bahn-Zugang'
      pin.setAttribute('aria-label', `${kind} ${pin.title}`)
      pin.setAttribute('aria-pressed', 'false')
      pin.hidden = true
      return { stop, platforms, pin }
    })
    this.pins.replaceChildren(...this.markers.map(({ pin }) => pin))
  }

  clear() {
    this.network = this.focused = this.selected = undefined
    this.markers = []
    this.pins.replaceChildren()
    this.legend.replaceChildren()
    this.key.hidden = this.info.hidden = true
    this.info.textContent = ''
  }

  draw(context: CanvasRenderingContext2D, view: ChartViewport) {
    if (!this.network) return
    context.save()
    context.lineCap = context.lineJoin = 'round'
    const lines = [...this.network.lines].sort((a, b) => Number(a.id === this.focused) - Number(b.id === this.focused))
    for (const { id, track } of lines) {
      if (!track.length) continue
      context.globalAlpha = this.opacity(id)
      context.beginPath()
      track.forEach(([x, z], index) => {
        const [px, py] = view.project([x + .5, z + .5])
        if (index) context.lineTo(px, py)
        else context.moveTo(px, py)
      })
      context.lineWidth = 8
      context.strokeStyle = INK
      context.stroke()
      context.lineWidth = 4
      context.strokeStyle = metroLineColors[id]
      context.stroke()
    }
    this.drawStations(context, view)
    context.restore()
  }

  private drawStations(context: CanvasRenderingContext2D, view: ChartViewport) {
    const boxes: Box[] = []
    const labels: { stop: MetroStop; x: number; y: number }[] = []
    const ordered = [...this.markers].sort((a, b) => this.markerOpacity(b) - this.markerOpacity(a))
    for (const marker of ordered) {
      const { stop, platforms, pin } = marker
      const [x, , z] = stop.entrance
      const at = view.project([x, z])
      pin.hidden = !inView({ left: at[0], top: at[1], right: at[0], bottom: at[1] }, view)
      if (pin.hidden) continue
      const [left, top] = this.placePin(at, view, boxes)
      pin.style.left = `${left}px`
      pin.style.top = `${top}px`
      for (const platform of platforms) {
        context.globalAlpha = this.opacity(platform.line)
        const rail = view.project([platform.rail[0], platform.rail[2]])
        context.beginPath()
        context.moveTo(...rail)
        context.lineTo(...at)
        context.lineTo(left, top)
        context.lineWidth = 4
        context.strokeStyle = INK
        context.stroke()
        context.lineWidth = 1.5
        context.strokeStyle = metroLineColors[platform.line]
        context.stroke()
      }
      if (this.markerOpacity(marker) === 1) labels.push({ stop, x: left, y: top })
    }

    context.globalAlpha = 1
    context.font = '700 12px system-ui'
    context.textBaseline = 'middle'
    context.lineWidth = 4
    context.strokeStyle = INK
    // The harbor entrances share a name. Give their badges separate hit targets and label the group once.
    const transfers = new Set<number>()
    for (const { stop, x, y } of labels) {
      const group = stop.interchange ?? (stop.transfer ? -1 : undefined)
      if (group !== undefined && transfers.has(group)) continue
      const width = Math.ceil(context.measureText(stop.name).width)
      const offset = PIN_RADIUS + 6
      const candidates = [x + offset, x - offset - width]
      for (const left of candidates) {
        const box = { left: left - 2, right: left + width + 2, top: y - 8, bottom: y + 8 }
        if (!inView(box, view) || boxes.some(other => overlaps(box, other))) continue
        boxes.push(box)
        context.fillStyle = '#f8fbff'
        context.strokeText(stop.name, left, y)
        context.fillText(stop.name, left, y)
        if (group !== undefined) transfers.add(group)
        break
      }
    }
  }

  private placePin([x, y]: ChartPoint, view: ChartViewport, boxes: Box[]): ChartPoint {
    for (const [dx, dy] of PIN_OFFSETS) {
      const left = Math.round(x + dx), top = Math.round(y + dy)
      const box = { left: left - PIN_RADIUS, right: left + PIN_RADIUS, top: top - PIN_RADIUS, bottom: top + PIN_RADIUS }
      if (!inView(box, view) || boxes.some(other => overlaps(box, other))) continue
      boxes.push(box)
      return [left, top]
    }
    return [Math.round(x), Math.round(y)]
  }

  private opacity(line: number) { return this.focused === undefined || this.focused === line ? 1 : .35 }

  private markerOpacity(marker: Marker) {
    return this.focused === undefined || marker.platforms.some(platform => platform.line === this.focused) ? 1 : .35
  }

  private selectLine(line: number) {
    this.focused = this.focused === line ? undefined : line
    this.selected = undefined
    this.updateSelection()
  }

  private selectStation(stop: MetroStop, platforms: MetroStop[]) {
    this.selected = this.selected === stop.id ? undefined : stop.id
    if (this.selected !== undefined && !platforms.some(platform => platform.line === this.focused)) this.focused = stop.line
    this.updateSelection()
  }

  private updateSelection() {
    const { network } = this
    if (!network) return
    for (const [i, entry] of Array.from(this.legend.children).entries()) {
      entry.setAttribute('aria-pressed', String(network.lines[i].id === this.focused))
    }
    for (const marker of this.markers) {
      const { stop, pin } = marker
      pin.setAttribute('aria-pressed', String(stop.id === this.selected))
      pin.toggleAttribute('data-dimmed', this.markerOpacity(marker) !== 1)
    }
    const marker = this.markers.find(entry => entry.stop.id === this.selected)
    const line = network.lines.find(entry => entry.id === this.focused)
    this.info.hidden = !line
    if (line && marker) {
      const stop = marker.stop
      const [x, , z] = stop.entrance
      const platform = marker.platforms.find(other => other.line === this.focused) ?? stop
      const transfers = metroTransferLines(platform, network.stops).map(id => `U${id + 1}`)
      const entrance = stop.sharedEntrance === 'underground' ? 'Kein Straßenzugang' :
        `${stop.surface ? 'Oberirdisch · ' : ''}Zugang bei X ${Math.floor(x)}, Z ${Math.floor(z)}`
      this.info.textContent = `${stop.name} · ${entrance}${transfers.length ? ` · Umstieg ${transfers.join(', ')}` : ''}`
    } else if (line) {
      this.info.textContent = line.stops.filter(stop => !stop.returning).map(({ id }) => network.stops[id].name)
        .join(line.kind === 'ring' ? ' · ' : line.stops.some(stop => stop.returning) ? ' ↔ ' : ' → ')
    } else this.info.textContent = ''
    this.redraw()
  }
}
