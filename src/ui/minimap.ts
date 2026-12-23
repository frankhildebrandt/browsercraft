import type { MapMark } from '../game/combat/combat-control'
import type { Pose } from '../game/player'
import type { World } from '../world/world'
import { ChartViewport } from 'slop3.js/navigation/viewport'
import { by } from './elements'
import type { IslandMapSource } from './island-map-source'
import { drawMapPorts } from './map-dock'

const LOCAL_SPAN = 192
const MIN_RASTER_SAMPLES = 48
interface MappedIsland { world: World; raster?: HTMLCanvasElement }

export class Minimap {
  private readonly panel = by('minimap')
  private readonly canvas = by<HTMLCanvasElement>('minimap-canvas')
  private readonly player = by('minimap-player')
  private readonly view = new ChartViewport()
  private island?: MappedIsland
  private shown = ''

  constructor(private readonly source: Pick<IslandMapSource, 'load'>) {}

  /** Prepare the terrain once per island and leave the HUD clear until the chart is ready. */
  async load(world: World) {
    if (this.island?.world === world) return
    this.panel.hidden = true
    const island: MappedIsland = { world }
    this.island = island
    try {
      const { side, rows, pixels } = await this.source.load(world)
      if (this.island !== island) return
      const raster = document.createElement('canvas')
      raster.width = side
      raster.height = rows
      const context = raster.getContext('2d')
      if (!context) {
        this.clear()
        return
      }
      context.putImageData(new ImageData(pixels, side, rows), 0, 0)
      island.raster = raster
      this.view.width = this.canvas.width
      this.view.height = this.canvas.height
      const blocksPerSample = Math.max(world.width / side, world.depth / rows)
      this.view.scale = this.view.width / Math.max(LOCAL_SPAN, MIN_RASTER_SAMPLES * blocksPerSample)
    } catch {
      if (this.island === island) this.clear()
    }
  }

  clear() {
    this.panel.hidden = true
    this.island = undefined
  }

  /** Keep north fixed as the player turns and scroll the terrain and the `marks` on it underneath their arrow. */
  render({ position: [x, , z], yaw }: Pick<Pose, 'position' | 'yaw'>, marks: readonly MapMark[] = []) {
    if (!this.island?.raster) return
    this.player.style.setProperty('--heading', `${-yaw}rad`)
    const view = this.view
    const shown = marks.map(mark => `${mark.x.toFixed(1)},${mark.z.toFixed(1)}${mark.sought ? '!' : ''}`).join()
    if (!this.panel.hidden && x === view.center[0] && z === view.center[1] && shown === this.shown) return
    this.shown = shown
    const context = this.canvas.getContext('2d')
    if (!context) return
    view.center = [x, z]
    context.clearRect(0, 0, view.width, view.height)
    context.imageSmoothingEnabled = false
    const { terrain, dock } = this.island.world
    const [left, top] = view.project([terrain.minX, terrain.minZ])
    context.drawImage(this.island.raster, left, top, terrain.width * view.scale, terrain.depth * view.scale)
    drawMapPorts(context, view, dock)
    for (const mark of marks) drawMark(context, view.project([mark.x, mark.z]), mark)
    this.panel.hidden = false
  }
}

function drawMark(context: CanvasRenderingContext2D, [x, y]: readonly [number, number], { color, large, sought }: MapMark) {
  const radius = large ? 6 : 3.4
  if (sought) drawTarget(context, x, y, radius + 3.6)
  context.beginPath()
  context.arc(x, y, radius, 0, Math.PI * 2)
  context.fillStyle = color
  context.strokeStyle = '#1a0d0a'
  context.lineWidth = 2
  context.fill()
  context.stroke()
}

/** A golden ring around the prey of a quest. */
function drawTarget(context: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  context.beginPath()
  context.arc(x, y, radius, 0, Math.PI * 2)
  for (const [strokeStyle, lineWidth] of [['#1a0d0a', 4.5], ['#ffd34a', 2.2]] as const) {
    Object.assign(context, { strokeStyle, lineWidth })
    context.stroke()
  }
}
