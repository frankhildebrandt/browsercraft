import type { Renderer } from '../render/renderer'
import { ChunkManager } from '../world/chunk-manager'
import { columnKey } from '../world/grid'
import type { SectionMesh } from '../world/mesher'
import { advanceDaylight, DAY_LENGTH } from '../world/night-sky'
import { hashAt, seedHash } from '../world/noise'
import { IslandWeather, WEATHER_PHASE, advanceWind } from '../world/weather'
import type { WindTravel } from '../world/weather'
import { World } from '../world/world'
import type { PreviewView } from './home-preview'

const RADIUS = 3
const INTERVAL = 15_000
const PREFETCH_LEAD = 10_000
const COLUMNS_PER_FRAME = 3
type ColumnMesh = [x: number, z: number, sections: readonly SectionMesh[]]

interface Preview {
  world: World
  view?: PreviewView
  weather: IslandWeather
  time: number
  weatherTime: number
  windTravel: WindTravel
  meshes: Map<string, ColumnMesh>
  chunks: ChunkManager
}

/** Survey the next camera in a chunk worker and reveal the preview in small mesh batches. */
export class HomeShowcase {
  private shown?: Preview
  private next?: Preview
  private shownAt = 0
  private retryAt = 0
  private painted = false

  constructor(private readonly renderer: Renderer, private readonly seed: () => string,
    private readonly fail: (error: string) => void, private readonly timing?: (ms: number) => void) {
    renderer.setIsland(undefined, RADIUS)
  }

  draw(now: number, elapsed: number, animation: number, reducedMotion: boolean, beforeRender: () => void) {
    const switchAt = this.shown ? this.shownAt + INTERVAL : now
    if (!this.next && now >= this.retryAt && switchAt - now <= PREFETCH_LEAD) this.next = this.prepare()
    const next = this.next
    next?.chunks.update(next.view?.eye, RADIUS, undefined, !this.shown)
    if (next?.view && next.chunks.loaded > 0 && next.chunks.pendingSurface === 0 && now >= switchAt) {
      this.shown?.chunks.dispose()
      this.shown = next
      this.shownAt = now
      this.next = undefined
      this.renderer.setMooring(next.world.dock.moored)
    }
    const scene = this.shown
    if (!scene?.view) {
      beforeRender()
      this.renderer.prepareStartup()
      return false
    }
    if (scene !== next) scene.chunks.update(scene.view.eye, RADIUS)
    let count = 0
    for (const [key, mesh] of scene.meshes) {
      this.renderer.setColumn(...mesh)
      scene.meshes.delete(key)
      if (++count === COLUMNS_PER_FRAME) break
    }
    const drift = reducedMotion ? 0 : Math.sin((now - this.shownAt) * .00035) * .052
    scene.windTravel = advanceWind(scene.windTravel, scene.weatherTime, elapsed, scene.weather)
    scene.weatherTime += elapsed
    scene.time = advanceDaylight(scene.time, elapsed)
    const weather = scene.weather.sample(scene.weatherTime, scene.time)
    const { eye, yaw, pitch } = scene.view
    weather.sky.bearing = -yaw + weather.sky.bearing * .26
    const tilt = weather.sky.strength > .25 ? .085 : 0
    beforeRender()
    const drawn = this.renderer.render(eye, yaw + drift, pitch + tilt, scene.time, animation, false, elapsed, weather, scene.world, scene)
    if (!drawn || this.painted || scene.meshes.size || !this.renderer.warmShaders()) return false
    this.painted = true
    return true
  }

  dispose() {
    this.next?.chunks.dispose()
    this.shown?.chunks.dispose()
    this.next = undefined
    this.shown = undefined
  }

  private prepare(): Preview {
    const seed = this.seed()
    const world = new World(seed, seed, [], undefined, false, undefined, 512)
    const hash = seedHash(seed)
    const weather = new IslandWeather(seed, world.terrain.biome)
    const weatherTime = (Math.floor(hashAt(0, 751, 0, hash) * 80) + .23 + hashAt(0, 752, 0, hash) * .52) * WEATHER_PHASE
    const time = hashAt(0, 750, 0, hash) * DAY_LENGTH
    const meshes = new Map<string, ColumnMesh>()
    const chunks = new ChunkManager(world, {
      setColumn: (x, z, sections) => meshes.set(columnKey(x, z), [x, z, sections]),
      appendColumn: (x, z, sections) => {
        const key = columnKey(x, z)
        const column = meshes.get(key)
        if (column) meshes.set(key, [x, z, [...column[2], ...sections]])
        else if (this.shown?.world === world) this.renderer.appendColumn(x, z, sections)
      },
      removeColumn: (x, z) => {
        meshes.delete(columnKey(x, z))
        if (this.shown?.world === world) this.renderer.removeColumn(x, z)
      },
    }, error => {
      if (this.next?.world !== world) return
      this.next.chunks.dispose()
      this.next = undefined
      this.retryAt = performance.now() + 2000
      if (!this.shown) this.fail(error)
    }, undefined, this.timing)
    const preview: Preview = { world, weather, time, weatherTime, windTravel: [0, 0], meshes, chunks }
    chunks.requestPreview(view => { preview.view = view })
    return preview
  }
}
