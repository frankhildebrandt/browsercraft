import { boatReach, courseFrom, pointOnCourse } from '../world/sea-chart'
import type { ChartPoint, SailingReach } from '../world/sea-chart'
import { ChartViewport } from 'slop3.js/navigation/viewport'
import { button, by, el } from './elements'

const CURRENT = '#f4edc5'
const ROUTE = '#84d7b4'
const DISTANT = '#a1bbc4'
const FULL = '#9ab0af'
const FRONTIER = '#e6b678'

interface ChartMarker { position: ChartPoint; node: HTMLElement }
interface ChartRoute { from: ChartPoint; to: ChartPoint; kind: 'direct' | 'distant' | 'full' }
const colors = { direct: ROUTE, distant: DISTANT, full: FULL }

export class SeaChartMap {
  private readonly panel = by('harbor-map-view')
  private readonly map = by('harbor-chart')
  private readonly canvas = by<HTMLCanvasElement>('harbor-chart-background')
  private readonly viewport = new ChartViewport()
  private origin: ChartPoint = [0, 0]
  private reach = boatReach
  private markers: ChartMarker[] = []
  private routes: ChartRoute[] = []
  private course?: number
  private framing: 'home' | 'fit' | 'manual' = 'home'
  private drag?: { id: number; x: number; y: number; moved: boolean }
  private frame?: number

  constructor(private readonly chooseHeading: (course: number) => void) {
    new ResizeObserver(() => this.redraw()).observe(this.map)
    by('chart-zoom-out').addEventListener('click', () => this.zoom(.8))
    by('chart-zoom-in').addEventListener('click', () => this.zoom(1.25))
    by('chart-home').addEventListener('click', () => this.reframe('home'))
    by('chart-fit').addEventListener('click', () => this.reframe('fit'))
    this.map.addEventListener('wheel', event => {
      event.preventDefault()
      const { left, top } = this.map.getBoundingClientRect()
      this.zoom(event.deltaY < 0 ? 1.2 : 1 / 1.2, [event.clientX - left, event.clientY - top])
    }, { passive: false })
    this.map.addEventListener('pointerdown', event => {
      if (event.button !== 0 || !(event.target instanceof Element) || event.target.closest('button')) return
      this.drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false }
      this.map.setPointerCapture(event.pointerId)
      this.map.focus({ preventScroll: true })
    })
    this.map.addEventListener('pointermove', event => {
      if (this.drag?.id !== event.pointerId) return
      const dx = event.clientX - this.drag.x, dy = event.clientY - this.drag.y
      if (!this.drag.moved && Math.hypot(dx, dy) < 5) return
      this.drag.moved = true
      this.map.classList.add('chart-dragging')
      this.pan(dx, dy)
      this.drag.x = event.clientX
      this.drag.y = event.clientY
    })
    this.map.addEventListener('pointerup', event => {
      if (this.drag?.id !== event.pointerId || this.drag.moved) return
      const { left, top } = this.map.getBoundingClientRect()
      const [x, z] = this.viewport.project(this.origin)
      const dx = event.clientX - left - this.map.clientLeft - x
      const dz = event.clientY - top - this.map.clientTop - z
      if (Math.hypot(dx, dz) >= 5) this.chooseHeading(courseFrom([dx, dz]))
    })
    this.map.addEventListener('lostpointercapture', event => {
      if (this.drag?.id !== event.pointerId) return
      this.drag = undefined
      this.map.classList.remove('chart-dragging')
    })
    this.map.addEventListener('keydown', event => {
      if (event.target !== this.map) return
      const step = 64
      switch (event.key) {
        case 'ArrowLeft': this.pan(step, 0); break
        case 'ArrowRight': this.pan(-step, 0); break
        case 'ArrowUp': this.pan(0, step); break
        case 'ArrowDown': this.pan(0, -step); break
        case '+': case '=': this.zoom(1.25); break
        case '-': this.zoom(.8); break
        case 'Home': this.reframe('home'); break
        case 'n': this.chooseHeading(0); break
        case 'o': this.chooseHeading(90); break
        case 's': this.chooseHeading(180); break
        case 'w': this.chooseHeading(270); break
        default: return
      }
      event.preventDefault()
    })
  }

  /** Start a chart around the current island, scaled to the reach of the vessel that sails from it. */
  reset(position: ChartPoint, name: string, reach: SailingReach = boatReach) {
    this.origin = position
    this.reach = reach
    this.framing = 'home'
    this.markers = []
    this.routes = []
    this.course = undefined
    this.map.replaceChildren(this.canvas)
    this.mark(position, name, el('div', 'chart-marker chart-current'), `Aktuelle Insel ${name}`)
  }

  destination(cell: ChartPoint, name: string, label: string, action: () => void, full = false) {
    const marker = button('', action, 'chart-marker')
    marker.disabled = full
    this.mark(cell, name, marker, label)
    this.route(this.origin, cell, full ? 'full' : 'direct')
  }

  selectCourse(course?: number) {
    this.course = course
    this.scheduleDraw()
  }

  distant(cell: ChartPoint, name: string) {
    this.mark(cell, name, el('div', 'chart-marker chart-distant'), `${name} · Über Zwischenstopps erreichbar`)
  }

  link(from: ChartPoint, to: ChartPoint) { this.route(from, to, 'distant') }

  show() {
    this.panel.hidden = false
    this.redraw()
  }

  hide() {
    this.panel.hidden = true
  }

  private mark(position: ChartPoint, name: string, node: HTMLElement, label: string) {
    node.append(el('span', 'chart-label', name))
    node.title = label
    node.setAttribute('aria-label', label)
    this.markers.push({ position, node })
    this.map.append(node)
  }

  private route(from: ChartPoint, to: ChartPoint, kind: ChartRoute['kind']) {
    this.routes.push({ from, to, kind })
  }

  private reframe(framing: 'home' | 'fit') {
    this.framing = framing
    this.scheduleDraw()
  }

  private pan(dx: number, dy: number) {
    if (!dx && !dy) return
    this.framing = 'manual'
    this.viewport.translate(dx, dy)
    this.scheduleDraw()
  }

  private zoom(factor: number, point = this.viewport.midpoint) {
    this.framing = 'manual'
    this.viewport.zoomAt(point, factor, Math.min(.008, this.viewport.scale), 3)
    this.scheduleDraw()
  }

  private scheduleDraw() {
    if (this.frame !== undefined) return
    this.frame = requestAnimationFrame(() => {
      this.frame = undefined
      this.redraw()
    })
  }

  private redraw() {
    const { clientWidth: width, clientHeight: height } = this.map
    if (!width || !height) return
    const { viewport } = this
    viewport.width = width
    viewport.height = height
    const home = this.origin
    const paddingX = Math.min(106, width * .23)
    const paddingY = Math.min(57, height * .2)
    const detailScale = Math.min(width / 2 - paddingX, height / 2 - paddingY) / this.reach.range
    if (this.framing === 'home') {
      viewport.scale = detailScale
      viewport.center = home
    } else if (this.framing === 'fit') {
      viewport.fit(this.markers.map(marker => marker.position), paddingX, paddingY, detailScale)
    }

    const origin = viewport.project(home)
    const context = this.canvas.getContext('2d')
    if (context) {
      this.drawWater(context, origin, this.reach.range * viewport.scale)
      if (this.course !== undefined) this.drawSearch(context, this.course)
      for (const route of this.routes) this.drawRoute(context, route)
    }
    for (const marker of this.markers) {
      const [x, y] = viewport.project(marker.position)
      marker.node.hidden = x < 0 || x > width || y < 0 || y > height
      if (marker.node.hidden) continue
      marker.node.style.left = `${x / width * 100}%`
      marker.node.style.top = `${y / height * 100}%`
    }
  }

  private drawWater(context: CanvasRenderingContext2D, anchor: ChartPoint, reach: number) {
    const { width, height, midpoint } = this.viewport
    const density = Math.min(2, window.devicePixelRatio || 1)
    const rasterWidth = Math.round(width * density)
    const rasterHeight = Math.round(height * density)
    if (this.canvas.width !== rasterWidth) this.canvas.width = rasterWidth
    if (this.canvas.height !== rasterHeight) this.canvas.height = rasterHeight
    context.setTransform(density, 0, 0, density, 0, 0)
    const water = context.createRadialGradient(...midpoint, 0, ...midpoint, Math.hypot(...midpoint))
    water.addColorStop(0, '#224e58')
    water.addColorStop(1, '#132e3f')
    context.fillStyle = water
    context.fillRect(0, 0, width, height)

    context.lineWidth = 1
    context.strokeStyle = '#b7d6da18'
    context.beginPath()
    for (let x = anchor[0] % 36; x < width; x += 36) { context.moveTo(x, 0); context.lineTo(x, height) }
    for (let y = anchor[1] % 36; y < height; y += 36) { context.moveTo(0, y); context.lineTo(width, y) }
    context.stroke()
    for (const division of [1, 2, 3]) {
      context.strokeStyle = division === 3 ? '#84d7b46b' : '#b7d6da30'
      context.beginPath()
      context.arc(...anchor, reach * division / 3, 0, Math.PI * 2)
      context.stroke()
    }
    context.font = '700 15px system-ui'
    context.fillStyle = CURRENT
    context.fillText('N ↑', 19, 28)
  }

  private drawRoute(context: CanvasRenderingContext2D, { from, to, kind }: ChartRoute) {
    context.strokeStyle = colors[kind]
    context.lineWidth = kind === 'distant' ? 1.4 : 2
    context.beginPath()
    context.moveTo(...this.viewport.project(from))
    context.lineTo(...this.viewport.project(to))
    context.stroke()
  }

  private drawSearch(context: CanvasRenderingContext2D, course: number) {
    const { searchStart, searchEnd, searchHalfWidth } = this.reach
    const project = (distance: number, sideways = 0) =>
      this.viewport.project(pointOnCourse(this.origin, course, distance, sideways))
    context.save()
    context.fillStyle = '#e6b67830'
    context.strokeStyle = FRONTIER
    context.lineWidth = 1.6
    context.beginPath()
    context.moveTo(...project(searchStart, -searchHalfWidth))
    context.lineTo(...project(searchEnd, -searchHalfWidth))
    context.lineTo(...project(searchEnd, searchHalfWidth))
    context.lineTo(...project(searchStart, searchHalfWidth))
    context.closePath()
    context.fill()
    context.stroke()
    context.setLineDash([6, 5])
    context.beginPath()
    context.moveTo(...this.viewport.project(this.origin))
    context.lineTo(...project(searchEnd))
    context.stroke()
    context.restore()
  }
}
