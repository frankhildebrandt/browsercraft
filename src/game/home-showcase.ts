import type { Renderer } from '../render/renderer'
import { ChunkManager } from '../world/chunk-manager'
import { columnKey } from '../world/grid'
import type { SectionMesh } from '../world/mesher'
import { DAY_LENGTH, skyPresets, timeForSky } from '../world/night-sky'
import type { SkyPreset } from '../world/night-sky'
import { hashAt, seedHash } from '../world/noise'
import { IslandWeather, WEATHER_PHASE, advanceWind } from '../world/weather'
import type { WindTravel } from '../world/weather'
import { World } from '../world/world'
import { homePreview } from './home-preview'
import type { PreviewView } from './home-preview'

const RADIUS = 3
const INTERVAL = 15_000
const PREFETCH_LEAD = 10_000
const skyEvents = (Object.keys(skyPresets) as SkyPreset[]).filter(event => event !== 'quiet')
type ColumnMesh = [x: number, z: number, sections: readonly SectionMesh[]]

interface Preview {
  world: World
  view: PreviewView
  weather: IslandWeather
  time: number
  weatherTime: number
  windTravel: WindTravel
  meshes: Map<string, ColumnMesh>
  chunks: ChunkManager
}

/** Preload one island ahead and swap its complete mesh set before the next draw. */
export class HomeShowcase {
  private shown?: Preview
  private next?: Preview
  private shownAt = 0
  private retryAt = 0

  constructor(private readonly renderer: Renderer, private readonly seed: () => string,
    private readonly fail: (error: string) => void) {
    renderer.setIsland(undefined, RADIUS)
  }

  draw(now: number, elapsed: number, animation: number, reducedMotion: boolean) {
    const firstFrame = !this.shown
    const switchAt = firstFrame ? now : this.shownAt + INTERVAL
    if (!this.next && now >= this.retryAt && switchAt - now <= PREFETCH_LEAD) this.next = this.prepare()
    const next = this.next
    next?.chunks.update(next.view.eye, RADIUS)
    if (next && next.chunks.pendingSurface === 0 && now >= switchAt) {
      this.shown?.chunks.dispose()
      this.shown = next
      this.shownAt = now
      this.next = undefined
      for (const mesh of next.meshes.values()) this.renderer.setColumn(...mesh)
      next.meshes.clear()
      this.renderer.setMooring(next.world.dock.moored)
    }
    const scene = this.shown
    if (!scene) return false
    const drift = reducedMotion ? 0 : Math.sin((now - this.shownAt) * .00035) * .052
    scene.windTravel = advanceWind(scene.windTravel, scene.weatherTime, elapsed, scene.weather)
    scene.weatherTime += elapsed
    scene.time = (scene.time + elapsed) % DAY_LENGTH
    const weather = scene.weather.sample(scene.weatherTime, scene.time)
    const { eye, yaw, pitch } = scene.view
    weather.sky.bearing = -yaw + weather.sky.bearing * .26
    const tilt = weather.sky.strength > .25 ? .085 : 0
    this.renderer.render(eye, yaw + drift, pitch + tilt, scene.time, animation, false, elapsed, weather, scene.world, scene)
    return firstFrame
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
    const view = homePreview(world.terrain, seed)
    const hash = seedHash(seed)
    const weather = new IslandWeather(seed, world.terrain.biome)
    const weatherTime = Math.floor(hashAt(0, 751, 0, hash) * 80) * WEATHER_PHASE + 22 + hashAt(0, 752, 0, hash) * 50
    let time = hashAt(0, 750, 0, hash) * DAY_LENGTH
    const conditions = weather.sample(weatherTime, time)
    if (conditions.cloud < .65 && conditions.fog < .35 && hashAt(0, 753, 0, hash) < .58) {
      const event = skyEvents[Math.floor(hashAt(0, 754, 0, hash) * skyEvents.length)]
      weather.skyOverride = event
      time = timeForSky(time, event)
    }
    const meshes = new Map<string, ColumnMesh>()
    const chunks = new ChunkManager(world, {
      setColumn: (x, z, sections) => {
        if (this.shown?.world === world) this.renderer.setColumn(x, z, sections)
        else meshes.set(columnKey(x, z), [x, z, sections])
      },
      appendColumn: (x, z, sections) => {
        if (this.shown?.world === world) this.renderer.appendColumn(x, z, sections)
        else {
          const key = columnKey(x, z)
          const column = meshes.get(key)
          if (column) meshes.set(key, [x, z, [...column[2], ...sections]])
        }
      },
      removeColumn: (x, z) => {
        if (this.shown?.world === world) this.renderer.removeColumn(x, z)
        else meshes.delete(columnKey(x, z))
      },
    }, error => {
      if (this.next?.world !== world) return
      this.next.chunks.dispose()
      this.next = undefined
      this.retryAt = performance.now() + 2000
      if (!this.shown) this.fail(error)
    })
    return { world, view, weather, time, weatherTime, windTravel: [0, 0], meshes, chunks }
  }
}
