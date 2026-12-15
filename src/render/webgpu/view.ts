import { ACESFilmicToneMapping, InstancedMesh, PerspectiveCamera, WebGPUCoordinateSystem, WebGPURenderer } from 'three/webgpu'
import type { BufferGeometry, DirectionalLight, Material, MeshStandardMaterial, Object3D, Scene } from 'three'
import { BoxCulling } from 'slop3.js/three/box-culling'
import { DirectionalShadows } from 'slop3.js/three/directional-shadows'
import { StaticDraws } from 'slop3.js/three/static-draws'
import { batchUniformUploads } from 'slop3.js/three/uniform-uploads'
import { batchVolumeUploads } from 'slop3.js/three/volume-uploads'
import type { FireEffects } from '../fire-effects'
import type { DistantLights } from '../distant-lights'
import type { GraphicsSettings } from '../graphics-quality'
import type { PostFrame } from '../post/post-pipeline'
import type { TerrainLighting } from '../terrain-lighting'
import type { BlockTextureAtlas } from '../block-texture-atlas'
import type { BlockCracks } from '../block-cracks'
import type { WaterReflection } from '../reflection'
import type { LandSection } from '../native-terrain/terrain'
import type { NativeWorld } from './native-world'
import { terrainBatches } from './terrain-batches'
import { TerrainGeometry } from 'slop3.js/three/terrain-geometry'
import { WebGpuCracks } from './cracks'
import { WebGpuGeometry } from './geometry'
import { WebGpuHeroes } from './hero-material'
import { WebGpuLandscape } from './landscape'
import { WebGpuPost } from './post'
import { WebGpuWeather, type WeatherResources } from './weather'
import { fadeIsland } from './weather/aerial'
import { WebGpuMotes } from './motes'
import { WebGpuSurface, type SurfaceResources } from './surface'
import { WebGpuOverview } from './overview'
import { WebGpuReflection } from './reflection'
import type { WebGpuOptions } from './options'

/** Three unrolls lights for built-in model materials. WebKit rejects the resulting shaders above this budget. */
const MODEL_LIGHTS = 16

export interface WorldResources extends SurfaceResources, WeatherResources, WebGpuOptions {
  sections: readonly LandSection[]
  isDetailed: () => boolean
  terrainLighting: TerrainLighting
  voyageVisibility: { value: number }
  fire: FireEffects
  distantLights: DistantLights
  scene: Scene
  sun: DirectionalLight
  reflection: WaterReflection
  atlas: BlockTextureAtlas
  cracks: BlockCracks
  land: readonly Material[]
  detailedLand: Material
  glass: MeshStandardMaterial
  ocean: Object3D
}

/** Draw the shared world on a second canvas. The original canvas retains focus, pointer lock and its WebGL context. */
export class WebGpuView {
  private readonly batches?: ReturnType<typeof terrainBatches>
  private readonly camera = new PerspectiveCamera()
  private readonly geometry = new WebGpuGeometry()
  private readonly heroes = new WebGpuHeroes()
  private readonly culling = new BoxCulling()
  private readonly draws: StaticDraws
  private readonly restoreVolume: () => void
  private readonly restoreUniforms: () => void
  private readonly cracks: WebGpuCracks
  private readonly events = new AbortController()
  private overview?: WebGpuOverview
  private readonly shadows: DirectionalShadows
  private readonly weather: WebGpuWeather
  private readonly surface: WebGpuSurface
  private readonly motes: WebGpuMotes
  private readonly glass
  private readonly terrainOnly
  readonly native?: NativeWorld
  readonly post = new WebGpuPost()
  readonly reflection: WebGpuReflection
  readonly landscape: WebGpuLandscape
  readonly device: GPUDevice

  static async create(input: HTMLCanvasElement, world: WorldResources, failed: (error: unknown) => void) {
    const canvas = document.createElement('canvas')
    canvas.setAttribute('aria-hidden', 'true')
    canvas.className = 'webgpu-world'
    const renderer = new WebGPURenderer({ canvas, alpha: false, powerPreference: 'high-performance' })
    try {
      await renderer.init()
      if (renderer.coordinateSystem !== WebGPUCoordinateSystem) throw new Error('Kein WebGPU-Adapter verfügbar.')
      renderer.toneMapping = ACESFilmicToneMapping
      const native = world.nativeTerrain ? await import('./native-world') : undefined
      const view = new WebGpuView(canvas, renderer, world, failed, native?.NativeWorld)
      input.after(canvas)
      // Terrain reads these positions directly. Only detach lights once the new renderer is ready.
      world.scene.remove(...view.terrainOnly)
      return view
    } catch (error) {
      if (renderer.initialized) renderer.dispose()
      throw error
    }
  }

  private constructor(readonly canvas: HTMLCanvasElement, readonly renderer: WebGPURenderer,
    private readonly world: WorldResources, readonly failed: (error: unknown) => void, Native?: typeof NativeWorld) {
    this.device = activeDevice(renderer, canvas)
    const { terrainLightField } = world.terrainLighting.uniforms
    this.restoreUniforms = batchUniformUploads(renderer.backend)
    this.restoreVolume = batchVolumeUploads(renderer.backend, this.device.queue, terrainLightField)
    const terrain = this.draws = new StaticDraws(renderer.backend, texture =>
      texture === world.snow.exposure.rainCeiling.value || texture === terrainLightField.value, world.terrainSubmission)
    const batches = this.batches = terrainBatches(renderer, this.device, Native ? false : world.batchTerrain,
      world.terrainSubmission ? undefined : terrain)
    this.shadows = new DirectionalShadows(world.sun, (material, source) => {
      if (source === world.detailedLand || world.land.includes(source)) {
        batches?.storage.prepare(material)
        terrain.prepare(material)
      }
    })
    this.cracks = new WebGpuCracks(world.cracks)
    this.reflection = new WebGpuReflection(world.reflection)
    this.surface = new WebGpuSurface(world)
    this.landscape = new WebGpuLandscape(world.atlas, world.atmosphere, world.sun, this.shadows, this.reflection,
      world.terrainLighting, this.surface)
    this.weather = new WebGpuWeather(world, this.shadows)
    const { water, grass, sky } = this.landscape
    const land = Native ? [] : [this.landscape.land, this.landscape.mappedLand, this.landscape.detailedLand]
    this.glass = this.landscape.lighting.glass(world.glass, world.atmosphere, world.sun)
    sky.outputNode = this.weather.skyMist
    this.weather.applyMist(true, ...land, this.glass)
    this.weather.applyMist(false, water, grass)
    fadeIsland(world.voyageVisibility, ...land, this.glass, grass)
    if (batches) for (const material of land) batches.storage.prepare(material)
    terrain.prepare(...land, water, grass, this.glass)
    this.motes = new WebGpuMotes(world.fire, world.distantLights)
    this.terrainOnly = world.fire.lights.slice(MODEL_LIGHTS)
    renderer.onDeviceLost = info => failed(new Error(info.message))
    this.device.addEventListener('uncapturederror', event => failed(new Error(event.error.message)), { signal: this.events.signal })
    renderer.info.autoReset = false
    renderer.setRenderObjectFunction((object, scene, camera, geometry, material, group, lights, clipping, pass) => {
      const motes = this.motes.mesh(object)
      if (motes && camera !== this.shadows.camera) {
        batches?.flush()
        renderer.renderObject(motes, scene, camera, motes.geometry, motes.material, group, lights, clipping, pass)
        return
      }
      const selected = camera === this.shadows.camera
        ? object.castShadow && this.shadows.caster(material)
        : this.material(object, geometry, material)
      if (!selected || !('geometry' in object)) return
      const section = geometry instanceof TerrainGeometry
      if (section && !this.culling.visible(object, geometry, camera, renderer.info.calls)) return
      const simple = !group && !pass && scene === world.scene && !scene.overrideMaterial
      if (batches && section && simple && (material === world.detailedLand || world.land.includes(material)) &&
        batches.append(geometry, object, scene, camera, selected, lights, clipping)) return
      batches?.flush()
      const view = this.geometry.get(geometry)
      if ((section || selected === grass) && simple &&
        terrain.submit(renderer.info, object, view, selected, camera, lights, clipping)) return
      const trees = selected === this.overview?.trees && object instanceof InstancedMesh ? object : undefined
      const matrices = trees?.instanceMatrix
      if (trees && matrices) trees.instanceMatrix = this.geometry.treeMatrices(matrices, view, selected, renderer.backend)
      object.geometry = view
      try {
        renderer.renderObject(object, scene, camera, view, selected, group, lights, clipping, pass)
      } finally {
        object.geometry = geometry
        if (trees && matrices) trees.instanceMatrix = matrices
      }
    })
    if (Native) {
      this.native = new Native(renderer, this.device, world, this.shadows, this.surface, this.landscape.lighting)
    }
  }

  configure(graphics: GraphicsSettings) {
    this.surface.configure(graphics)
    this.post.configure(this.renderer, graphics, this.canvas.width, this.canvas.height)
  }

  /** Replace the WebGL shader materials. Built-in materials still draw the actors, vehicles, markers and equipment. */
  private material(object: Object3D, geometry: BufferGeometry, material: Material) {
    const { sky, water, ocean, land, distant } = this.world
    if (object === sky) return this.landscape.sky
    if (material === water) return object.parent === ocean && this.overview ? this.overview.sea : this.landscape.water
    if (material === this.world.glass) return this.glass
    if (material === this.world.detailedLand) return this.landscape.pbr
    if (land.includes(material)) return this.landscape.land
    if (this.overview && (geometry.hasAttribute('snowRetention') || geometry.hasAttribute('constructionTile') ||
      object.parent === distant.object)) return this.overview.material(geometry)
    if (geometry.hasAttribute('grassRoot')) return this.landscape.grass
    if ('isShaderMaterial' in material) {
      return this.cracks.material(material) ?? this.weather.material(material) ?? this.motes.material(material)
    }
    return this.heroes.material(material)
  }

  private updateOverview(radius: number) {
    const { distant } = this.world
    const columns = distant.columnMask ?? undefined
    if (this.overview?.columns !== columns || this.overview && this.overview.transitionMask !== distant.transitionMask) {
      this.overview?.dispose()
      this.overview = columns && distant.waterMask ? new WebGpuOverview(columns, distant.waterMask,
        distant, this.world.atlas.color, this.landscape.water) : undefined
      if (this.overview) {
        this.surface.applyOverview(this.overview)
        this.weather.applyMist(false, ...this.overview.materials)
        fadeIsland(this.world.voyageVisibility, ...this.overview.materials)
      }
    }
    if (this.overview) this.overview.radius.value = distant.object.visible ? radius : -1
  }

  /** Update shared passes before the main view. Only the main view contributes to the HUD's draw count. */
  render(camera: PerspectiveCamera, radius: number, time: number, updateShadow: boolean, reflect: boolean, frame: PostFrame,
    equipment?: () => void) {
    const { scene, sky } = this.world
    this.updateOverview(radius)
    this.landscape.water.depthWrite = this.world.water.depthWrite
    if (this.overview) this.overview.sea.depthWrite = this.world.water.depthWrite
    this.landscape.lighting.update(this.world.fire.lights)
    const shaded = this.shadows.render(this.renderer, scene, updateShadow)
    this.surface.update(this.renderer, this.landscape.sky, camera, time)
    const start = performance.now()
    const reflected = this.reflection.capture(this.renderer, scene, camera, sky, time, !shaded, reflect)
    const reflectionMs = performance.now() - start
    this.camera.copy(camera, false)
    this.renderer.info.reset()
    frame.shadow = this.shadows.map
    const postMs = this.post.render(this.renderer, scene, this.camera, frame, equipment)
    return { shaded, reflected, reflectionMs, postMs }
  }

  dispose() {
    this.world.scene.add(...this.terrainOnly)
    this.events.abort()
    this.canvas.remove()
    this.renderer.onDeviceLost = () => {}
    this.renderer.setRenderObjectFunction(null)
    this.draws.dispose()
    this.restoreVolume()
    this.restoreUniforms()
    this.native?.dispose()
    this.post.dispose()
    this.motes.dispose()
    this.weather.dispose()
    this.surface.dispose()
    this.batches?.dispose()
    this.geometry.dispose()
    this.heroes.dispose()
    this.cracks.dispose()
    this.overview?.dispose()
    this.glass.dispose()
    this.landscape.dispose()
    this.reflection.dispose()
    this.shadows.dispose()
    this.renderer.dispose()
  }
}

/** WebKit can omit getConfiguration. Three's initialized WebGPU backend owns the same device. */
function activeDevice(renderer: WebGPURenderer, canvas: HTMLCanvasElement): GPUDevice {
  const device = canvas.getContext('webgpu')?.getConfiguration?.()?.device
  if (device) return device
  if ('device' in renderer.backend) return renderer.backend.device as GPUDevice
  throw new Error('Das aktive WebGPU-Gerät ist nicht zugänglich.')
}
