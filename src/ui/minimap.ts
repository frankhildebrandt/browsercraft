import type { Pose } from '../game/player'
import type { World } from '../world/world'
import { ChartViewport } from 'slop3.js/navigation/viewport'
import { by } from './elements'
import type { IslandMapSource } from './island-map-source'
import { drawMapDock } from './map-dock'

const LOCAL_SPAN = 192
const MIN_RASTER_SAMPLES = 48
interface MappedIsland { world: World; raster?: HTMLCanvasElement }

export class Minimap {
  private readonly panel = by('minimap')
  private readonly canvas = by<HTMLCanvasElement>('minimap-canvas')
  private readonly player = by('minimap-player')
  private readonly view = new ChartViewport()
  private island?: MappedIsland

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

  /** Keep north fixed as the player turns and scroll the terrain underneath their arrow. */
  render({ position: [x, , z], yaw }: Pick<Pose, 'position' | 'yaw'>) {
    if (!this.island?.raster) return
    this.player.style.setProperty('--heading', `${-yaw}rad`)
    const view = this.view
    if (!this.panel.hidden && x === view.center[0] && z === view.center[1]) return
    const context = this.canvas.getContext('2d')
    if (!context) return
    view.center = [x, z]
    context.clearRect(0, 0, view.width, view.height)
    context.imageSmoothingEnabled = false
    const { terrain, dock } = this.island.world
    const [left, top] = view.project([terrain.minX, terrain.minZ])
    context.drawImage(this.island.raster, left, top, terrain.width * view.scale, terrain.depth * view.scale)
    const [dockX, , dockZ] = dock.position
    drawMapDock(context, view.project([dockX, dockZ]))
    this.panel.hidden = false
  }
}
