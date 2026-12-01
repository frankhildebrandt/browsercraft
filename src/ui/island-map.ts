import type { MetroNetwork } from '../world/metro/network'
import type { Session } from '../game/session'
import type { Peer } from '../multiplayer/protocol'
import { biomeName } from '../world/biomes'
import { islandMapWithBuildings } from '../world/island-map-data'
import type { IslandMapData } from '../world/island-map-data'
import type { IslandMapRequest } from '../world/island-map.worker'
import type { ChartPoint } from '../world/sea-chart'
import type { Terrain } from '../world/terrain'
import { ChartViewport } from './chart-viewport'
import { by, el } from './elements'
import { IslandTrailLayer } from './island-trail-layer'
import { IslandMetroLayer } from './island-metro-layer'
import { drawCableways } from './island-cableway-layer'

export class IslandMap {
  private readonly map = by('island-map-viewport')
  private readonly canvas = by<HTMLCanvasElement>('island-map-canvas')
  private readonly status = by('island-map-status')
  private readonly markers = by('island-map-peers')
  private readonly peerKey = by('island-map-peer-key')
  private readonly raster = document.createElement('canvas')
  private readonly view = new ChartViewport()
  private readonly trails = new IslandTrailLayer()
  private readonly metro = new IslandMetroLayer(() => this.schedule())
  private session?: Session
  private peers: readonly Peer[] = []
  private readonly peerMarkers = new Map<string, HTMLElement>()
  /** The player's own arrow, kept in the marker layer above signs and stations. */
  private readonly self = el('span', 'island-map-self')
  private worker?: Worker
  private cache?: { terrain: Terrain; data: IslandMapData }
  private fitScale = 1
  private fitting = true
  private frame?: number
  private drag?: { id: number; x: number; y: number }

  constructor(close: () => void) {
    by('close-island-map').addEventListener('click', close)
    by('island-map-in').addEventListener('click', () => this.zoom(1.25))
    by('island-map-out').addEventListener('click', () => this.zoom(.8))
    by('island-map-fit').addEventListener('click', () => this.fit())
    new ResizeObserver(() => this.schedule()).observe(this.map)
    this.map.addEventListener('wheel', event => {
      event.preventDefault()
      if (!event.deltaY) return
      const { left, top } = this.map.getBoundingClientRect()
      this.zoom(event.deltaY < 0 ? 1.25 : .8,
        [event.clientX - left - this.map.clientLeft, event.clientY - top - this.map.clientTop])
    }, { passive: false })
    this.map.addEventListener('pointerdown', event => {
      if (event.button !== 0 || (event.target instanceof Element && event.target.closest('[data-map-sign], [data-map-station]'))) return
      this.drag = { id: event.pointerId, x: event.clientX, y: event.clientY }
      this.map.setPointerCapture(event.pointerId)
      this.map.focus({ preventScroll: true })
    })
    this.map.addEventListener('pointermove', event => {
      if (this.drag?.id !== event.pointerId) return
      this.pan(event.clientX - this.drag.x, event.clientY - this.drag.y)
      this.drag.x = event.clientX
      this.drag.y = event.clientY
    })
    this.map.addEventListener('lostpointercapture', () => { this.drag = undefined })
    this.map.addEventListener('keydown', event => {
      const step = 64
      switch (event.key) {
        case 'ArrowLeft': this.pan(step, 0); break
        case 'ArrowRight': this.pan(-step, 0); break
        case 'ArrowUp': this.pan(0, step); break
        case 'ArrowDown': this.pan(0, -step); break
        case '+': case '=': this.zoom(1.25); break
        case '-': this.zoom(.8); break
        case 'Home': this.fit(); break
        default: return
      }
      event.preventDefault()
    })
  }

  show(session: Session, metro?: MetroNetwork) {
    this.hide()
    this.session = session
    this.metro.load(metro)
    const { world, player } = session
    const { terrain } = world
    const [x, y, z] = player.pose.position.map(Math.floor)
    const site = world.prefabAt(player.pose.position)?.design
    const history = by<HTMLDetailsElement>('island-map-local-history')
    history.open = false
    history.hidden = !site
    if (site) {
      by('island-map-history-title').textContent = `Ortschronik lesen · ${site.name}`
      by('island-map-history-text').replaceChildren(...site.lore.stories.map(story => el('p', '', story)))
    }
    by('island-map-title').textContent = session.name
    by('island-map-detail').textContent = `${biomeName(terrain.biome)} · X ${x} · Y ${y} · Z ${z}`
    this.fit()
    if (this.cache?.terrain === terrain) {
      this.paint(this.cache.data)
      return
    }

    this.cache = undefined
    this.status.textContent = 'Karte wird gezeichnet …'
    try {
      const worker = new Worker(new URL('../world/island-map.worker.ts', import.meta.url), { type: 'module' })
      this.worker = worker
      worker.onmessage = ({ data }: MessageEvent<IslandMapData>) => {
        if (this.worker !== worker) return
        worker.terminate()
        this.worker = undefined
        this.cache = { terrain, data }
        this.paint(data)
      }
      worker.onerror = worker.onmessageerror = () => {
        if (this.worker !== worker) return
        worker.terminate()
        this.worker = undefined
        this.status.textContent = 'Die Karte konnte nicht geladen werden.'
      }
      const { version, width, depth, biome, shape } = terrain
      worker.postMessage({ seed: world.seed, generator: version, width, depth, biome, shape } satisfies IslandMapRequest)
    } catch {
      this.worker?.terminate()
      this.worker = undefined
      this.status.textContent = 'Die Karte konnte nicht geladen werden.'
    }
  }

  updatePlayerPosition() { this.schedule() }

  setPeers(peers: readonly Peer[]) {
    this.peers = peers
    this.peerKey.hidden = !peers.length
    if (this.session) this.drawPeers()
  }

  hide() {
    this.worker?.terminate()
    this.worker = undefined
    this.session = undefined
    this.metro.clear()
    this.drag = undefined
    this.markers.replaceChildren()
    this.peerMarkers.clear()
    this.trails.clear()
    if (this.frame !== undefined) cancelAnimationFrame(this.frame)
    this.frame = undefined
  }

  private paint(data: IslandMapData) {
    const world = this.session?.world
    if (!world) return
    this.raster.width = data.side
    this.raster.height = data.rows
    const context = this.raster.getContext('2d')
    if (!context) {
      this.status.textContent = 'Die Karte konnte nicht gezeichnet werden.'
      return
    }
    const pixels = islandMapWithBuildings(data, world.width, world.constructionBlocks(), world.depth)
    context.putImageData(new ImageData(pixels, data.side, data.rows), 0, 0)
    this.trails.load(world)
    this.status.textContent = ''
    this.schedule()
  }

  private fit() {
    this.fitting = true
    this.schedule()
  }

  private pan(dx: number, dy: number) {
    if ((!dx && !dy) || !this.session) return
    this.fitting = false
    this.view.translate(dx, dy)
    this.schedule()
  }

  private zoom(factor: number, point = this.view.midpoint) {
    if (!this.session) return
    this.fitting = false
    this.view.zoomAt(point, factor, this.fitScale * .8, Math.max(2, this.fitScale * 4))
    this.schedule()
  }

  private schedule() {
    if (!this.session || this.frame !== undefined) return
    this.frame = requestAnimationFrame(() => {
      this.frame = undefined
      this.draw()
    })
  }

  private draw() {
    const session = this.session
    const { clientWidth: width, clientHeight: height } = this.map
    const context = this.canvas.getContext('2d')
    if (!session || !width || !height || !context) return
    const { view } = this
    view.width = width
    view.height = height
    const terrain = session.world.terrain
    this.fitScale = Math.min(width / terrain.width, height / terrain.depth) * .91
    if (this.fitting) {
      view.center = [terrain.minX + terrain.width / 2, terrain.minZ + terrain.depth / 2]
      view.scale = this.fitScale
    }
    const density = Math.min(2, devicePixelRatio || 1)
    const rasterWidth = Math.round(width * density), rasterHeight = Math.round(height * density)
    if (this.canvas.width !== rasterWidth) this.canvas.width = rasterWidth
    if (this.canvas.height !== rasterHeight) this.canvas.height = rasterHeight
    context.setTransform(density, 0, 0, density, 0, 0)
    context.clearRect(0, 0, width, height)
    if (this.cache?.terrain !== session.world.terrain || this.status.textContent) return
    const [left, top] = view.project([terrain.minX, terrain.minZ])
    context.imageSmoothingEnabled = false
    context.drawImage(this.raster, left, top, terrain.width * view.scale, terrain.depth * view.scale)
    this.trails.draw(context, view)
    const cableways = session.world.cableways
    by('island-map-cableway-key').hidden = !cableways.length
    drawCableways(context, view, cableways)
    this.metro.draw(context, view)

    const [dockX, , dockZ] = session.world.dock.position
    this.mark(context, view.project([dockX, dockZ]), '#9af4db')
    this.drawSelf(session)
    this.drawPeers()
  }

  /** Point the player's arrow along their view; it lives above signs and stations so it is never hidden. */
  private drawSelf(session: Session) {
    if (!this.self.isConnected) this.markers.append(this.self)
    const { position: [x, , z], yaw } = session.player.pose
    const [left, top] = this.view.project([x, z])
    this.self.hidden = left < 0 || left > this.view.width || top < 0 || top > this.view.height
    this.self.style.left = `${Math.round(left)}px`
    this.self.style.top = `${Math.round(top)}px`
    this.self.style.setProperty('--heading', `${-yaw}rad`)
  }

  private drawPeers() {
    if (!this.session || this.status.textContent) return
    for (const [id, node] of this.peerMarkers) {
      if (this.peers.some(peer => peer.id === id)) continue
      node.remove()
      this.peerMarkers.delete(id)
    }
    for (const { id, name, pose: { position: [x, , z] } } of this.peers) {
      let node = this.peerMarkers.get(id)
      if (!node) {
        node = el('span', 'island-map-peer', name)
        this.markers.append(node)
        this.peerMarkers.set(id, node)
      }
      const [left, top] = this.view.project([x, z])
      node.hidden = left < 0 || left > this.view.width || top < 0 || top > this.view.height
      node.style.left = `${Math.round(left)}px`
      node.style.top = `${Math.round(top)}px`
    }
  }

  /** Draw the dock or a player arrow in screen pixels so it stays legible while zooming. */
  private mark(context: CanvasRenderingContext2D, [x, y]: ChartPoint, color: string, yaw?: number) {
    context.save()
    context.translate(x, y)
    context.beginPath()
    if (yaw === undefined) {
      context.moveTo(0, -7)
      context.lineTo(7, 0)
      context.lineTo(0, 7)
      context.lineTo(-7, 0)
    } else {
      context.rotate(-yaw)
      context.moveTo(0, -11)
      context.lineTo(7, 7)
      context.lineTo(0, 4)
      context.lineTo(-7, 7)
    }
    context.closePath()
    context.strokeStyle = '#102126'
    context.lineWidth = 5
    context.stroke()
    context.fillStyle = color
    context.fill()
    context.restore()
  }
}
