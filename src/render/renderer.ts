import { MetroTrains } from './metro-trains'
import { CablewayRenderer } from './cableways'
import type { CablewayRoute } from '../world/cableway/route'
import { cablewayFrame, cablewaySeat, isCablewayRide } from '../world/cableway/service'
import type { MetroNetwork } from '../world/metro/network'
import {
  ACESFilmicToneMapping, AgXToneMapping, Box3, BufferGeometry, Color, Fog,
  Group, InstancedMesh, MathUtils, Mesh, MeshLambertMaterial, MeshStandardMaterial,
  NeutralToneMapping, PerspectiveCamera, Scene, Vector3, WebGLRenderer,
} from 'three'
import { SIZE, WIDTH, columnKey } from '../world/grid'
import type { BlockReader, Vec3 } from '../world/grid'
import type { Hit } from '../world/raycast'
import type { SectionMesh } from '../world/mesher'
import type { Fires } from '../game/fire'
import type { LinerFrame } from '../game/liner-track'
import type { CrossingView } from '../game/voyage'
import type { LinerModel } from '../world/liner-model'
import type { LinerMooring } from '../world/liner-port'
import type { IslandMoment } from '../game/island-clock'
import { AlpineRockPalette } from './alpine-rock-palette'
import { BiomeLook } from './biome-look'
import { BlockSurfaceDetail } from './block-surface-detail'
import { BlockTextureAtlas } from './block-texture-atlas'
import { Boat } from './boat'
import { OrbitalSky } from './orbital-sky'
import { Rocket } from './rocket'
import { MillDrives } from './klopfstein/drives'
import { animateFurnaceFire } from './liner/furnace-fire'
import { PassageShip } from './liner/passage-ship'
import { LinerWorks } from './liner/works'
import { CampfireModels } from './campfire'
import { DistantLights } from './distant-lights'
import { DetailRange } from './detail-range'
import { DistantTerrain } from './distant-terrain'
import type { BuildOverview } from './distant-terrain'
import { makeAtmosphere, makeSky } from './environment'
import { FireEffects } from './fire-effects'
import { GrassRenderer } from './grass'
import { applyGroundRain } from './ground-rain'
import { GroundSnow } from './ground-snow'
import {
  activeShader, activeWeather, detailResolution, graphicsProfiles, highResolution, lightSetup, readGraphics, renderPixelRatio, renderSize, shadowSetup,
  useAntialiasing,
} from './graphics-quality'
import type { GraphicsSettings } from './graphics-quality'
import { GroundMist, groundMistStrength } from './ground-mist'
import { HeldItem } from './held-item'
import { HandTorchModels } from './hand-torch-model'
import { CARRIED_TORCH_REACH, MAX_CARRIED_TORCHES, carriedTorchPosition } from './carried-torch-light'
import type { Pose } from '../game/player'
import { ImageAntialiasing } from 'slop3.js/three/framebuffer-fxaa'
import { animateLava } from './lava'
import { LavaGlow } from './lava-glow'
import { LandSections } from './land-sections'
import { OceanRenderer } from './ocean'
import { Particles } from './particles'
import { PrimedCharges } from './primed-charges'
import { VolumetricClouds } from './volumetric-clouds'
import { seaHorizon, SUN_DISK_RADIUS } from './solar-horizon'
import { Avatars } from './avatars'
import type { AvatarFrame } from './avatars'
import { NpcFigures } from './npc-figures'
import { IslandUnicorns } from './island-unicorns'
import { FightScene } from './combat/fight-scene'
import { MobFigures } from './mobs/mob-figures'
import type { QuestMark } from '../game/quests/quest-marks'
import type { NpcFigure } from '../game/npcs/npc-roster'
import type { Avatar, Peer } from '../multiplayer/protocol'
import { hideBelowMirror, OVERLAY_LAYER, UNMIRRORED_LAYER, WATER_LAYER, WATER_PLANE, WaterReflection } from './reflection'
import { SkyLighting } from './sun'
import { makeAtlas, type BlockAtlas } from './materials/atlas'
import { loadAtlas } from './materials/atlas-loader'
import { makeIcons } from './textures'
import { makeWater } from './water'
import { weatherProfiles } from './weather-quality'
import { SEA_WAVE_HEIGHT, SeaMotion } from './sea-state'
import { Precipitation } from './precipitation'
import { WeatherWonders } from './weather-wonders'
import { clearWeather } from '../world/weather'
import { DAY_LENGTH, skyPresets } from '../world/night-sky'
import type { WeatherFrame } from '../world/weather'
import type { World } from '../world/world'
import type { LodQuality } from '../world/lod-quality'
import { glassMaterial } from './window-glass'
import { BlockOutline } from './block-outline'
import { BlockCracks } from './block-cracks'
import { UnderwaterView } from './underwater'
import { previewRange, viewRange, weatherRange } from './view-range'
import { applyWaterLighting } from './water-caustics'
import { applySkylight } from './skylight-material'
import { TerrainColumn } from './terrain-column'
import { TerrainGeometry } from 'slop3.js/three/terrain-geometry'
import { TerrainLighting } from './terrain-lighting'
import { TerrainFog } from './terrain-fog'
import { skyExposure } from '../world/skylight'
import { caveDaylight } from '../world/cave-daylight'
import { VoyageFade } from './voyage-fade'
import { Arrivals } from './arrivals'
import { ShaderGate, type LinkedProgram } from './shader-gate'
import { RenderStartup } from 'slop3.js/three/startup'
import { skipDarkPointLights } from 'slop3.js/three/shader-feature'
import { supportedPointLights } from './local-lights'
import { PostPipeline, type PostFrame } from './post/post-pipeline'
import { resolveEffects } from './graphics-effects'
import { EnvironmentLighting } from './environment-lighting'
import { ScreenReflections } from 'slop3.js/three/screen-reflections'
import { ParallaxRelief } from './parallax-relief'
import type { WebGpuOptions } from './webgpu/options'
import type { WebGpuView } from './webgpu/view'

const MAX_SHADOW_RADIUS = 135
const toneMapping = { filmic: ACESFilmicToneMapping, natural: AgXToneMapping, neutral: NeutralToneMapping }

/** A crossing that may show the ocean liner under way and hide the one moored on the island in sight. */
export type LinerCrossing = CrossingView & { liner?: LinerFrame; mooring?: LinerMooring }

export class Renderer {
  private readonly gl: WebGLRenderer
  private gpu?: WebGpuView
  private readonly scene = new Scene()
  private readonly camera = new PerspectiveCamera(69, 1, .055, 174)
  private readonly terrain = new Group()
  private readonly columnBounds = new Box3()
  private readonly shaders = new ShaderGate(() => this.compileScene(), () => this.linkedPrograms)
  private readonly arrivals = new Arrivals(new ShaderGate(() => { if (!this.gpu) this.compileScene() }, () => this.linkedPrograms))
  /** The island or preview is still loading behind an opaque screen, so frames may wait for their shaders. */
  private covered = false
  private readonly columnCorner = new Vector3()
  private readonly metro = new MetroTrains()
  private readonly cableCars = new CablewayRenderer()
  private cableRoutes?: readonly CablewayRoute[]
  private cablewayWorld?: World
  private readonly detail = new DetailRange()
  private readonly alpineRock: AlpineRockPalette
  private readonly distantTerrain: DistantTerrain
  private readonly columns = new Map<string, TerrainColumn>()
  private readonly openSeaMeshes = new Set<Mesh>()
  private commonSea = false
  private readonly fog = new Fog(0xb7d9d4, 40, 88)
  private readonly lavaGlow = new LavaGlow()
  private readonly riftLava = { value: 0 }
  private readonly look = new BiomeLook()
  private readonly sandHorizon = new Color(0xd9ac78)
  private readonly eclipseSky = new Color(0x32364f)
  private readonly eclipseHorizon = new Color(0x768d82)
  private readonly ashHorizon = new Color(0xa1653e)
  private readonly emberHorizon = new Color(0x633424)
  private readonly lighting = new SkyLighting()
  private readonly atmosphere = makeAtmosphere()
  readonly clouds = new VolumetricClouds(this.atmosphere)
  private readonly underwater = new UnderwaterView()
  private readonly precipitation = new Precipitation()
  private readonly wonders = new WeatherWonders(this.precipitation.ground)
  private readonly snow = new GroundSnow(this.precipitation.ground)
  private readonly groundMist = new GroundMist(this.precipitation.ground, this.atmosphere.mistColor)
  private readonly terrainFog = new TerrainFog(this.atmosphere, this.underwater, this.groundMist)
  private readonly sky = makeSky(this.atmosphere, this.underwater, this.groundMist, this.clouds.sunlight)
  private readonly terrainLighting = new TerrainLighting()
  private readonly water = makeWater(this.atmosphere, this.underwater, this.groundMist, this.terrainLighting, this.detail, this.terrainFog.uniforms)
  private readonly glass = glassMaterial()
  private readonly grass = new GrassRenderer(this.snow, this.terrainFog, this.precipitation.fireflies)
  private readonly groundWetness = { value: 0 }
  private readonly heldItem: HeldItem
  private readonly imageAntialiasing = new ImageAntialiasing()
  private readonly post = new PostPipeline()
  private readonly postSun = { direction: new Vector3(), color: new Color(), strength: 0 }
  private readonly environmentLighting = new EnvironmentLighting(this.sky, this.scene)
  private readonly screenReflections = new ScreenReflections(this.post.history.uniforms)
  private readonly parallax = new ParallaxRelief()
  private readonly avatars: Avatars
  private readonly npcs = new NpcFigures()
  readonly unicorns = new IslandUnicorns()
  private readonly mobs = new MobFigures()
  /** The mobs of the island and the fights with them. */
  readonly fights: FightScene
  /** Hears how strongly the ground trembles under a fight at a place, 1 for a heavy blow. */
  onTremble?: (at: Vec3, strength: number) => void
  private peers: readonly Peer[] = []
  private readonly projected = new Vector3()
  private readonly millDrives: MillDrives
  private readonly linerWorks: LinerWorks
  private readonly campfires = new CampfireModels()
  private lightSourceState?: { world: World; fire: Fires; voxels: number; flames: number }
  private readonly fire = new FireEffects(this.terrainFog.uniforms)
  private readonly voyageFade = new VoyageFade()
  private readonly distantLights = new DistantLights(this.terrainFog.uniforms, this.voyageFade)
  private readonly reflection = new WaterReflection()
  private readonly ocean: OceanRenderer
  private readonly boat = new Boat()
  private rocket?: Rocket
  private orbit?: OrbitalSky
  private readonly orbitalLight = new Vector3(.66, .64, .45).normalize()
  private readonly spaceTop = new Color(0x030615)
  private readonly spaceHorizon = new Color(0x273652)
  private readonly seaMotion = new SeaMotion()
  private voyage?: LinerCrossing & { avatar: Avatar }
  private readonly passageShip: PassageShip
  private readonly detailedLand: MeshStandardMaterial
  private readonly simpleLand: MeshLambertMaterial
  private readonly previewLand: MeshLambertMaterial
  private readonly startup?: RenderStartup
  private readonly blockTextures: BlockTextureAtlas
  private readonly previewSample: Mesh
  private readonly simpleSample: Mesh
  private readonly detailedSample: Mesh
  private readonly landSections = new LandSections(mesh => this.styleLand(mesh))
  private readonly selection = new BlockOutline(1.012, 0xfff1c5, .9)
  private readonly placement = new BlockOutline(1.02, 0x96ffe4, .66)
  private readonly cracks: BlockCracks
  private readonly direction = new Vector3()
  private readonly up = new Vector3(0, 1, 0)
  private readonly dayTop = new Color(0x669ed8)
  private readonly nightTop = new Color(0x102449)
  private readonly dayHorizon = new Color(0xbcd6e6)
  private readonly nightHorizon = new Color(0x354961)
  private readonly dawnHorizon = new Color(0xe7a47a)
  private readonly overcastTop = new Color(0x718392)
  private readonly overcastHorizon = new Color(0x9daeb6)
  private readonly eveningViolet = new Color(0x7551a5)
  private readonly eveningPeach = new Color(0xf4a061)
  private readonly eveningGold = new Color(0xffc072)
  private readonly eveningAmber = new Color(0xae5b4b)
  private graphics = readGraphics({})
  private detailRadius = 64
  private fogNear = 43
  private fogFar = 74
  private previewRadius?: number
  private presented = false
  private backdropVisible = false
  private renderedShadows = false
  private renderedReflection = false
  private overviewWork?: ReturnType<DistantTerrain['prepareFrame']>
  private readonly renderTimes = { startup: 0, overview: 0, scene: 0, lod: 0, seams: 0, lights: 0, effects: 0, reflection: 0, draw: 0, antialiasing: 0, post: 0 }
  readonly particles = new Particles()
  readonly charges: PrimedCharges
  readonly icon: (id: number) => string

  private static context(canvas: HTMLCanvasElement) {
    const context = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' })
    if (!context) throw new Error('WebGL2 ist hier nicht verfügbar. Browsercraft benötigt einen Desktopbrowser mit aktivierter Hardwarebeschleunigung.')
    return context
  }

  /** Check the graphics context before loading or generating the release atlas. */
  static async forGame(canvas: HTMLCanvasElement, version: string) {
    const context = Renderer.context(canvas)
    return new Renderer(canvas, new BlockSurfaceDetail({ version }), undefined, { context, atlas: await loadAtlas(Boolean(version)) })
  }

  constructor(readonly canvas: HTMLCanvasElement, readonly blockSurfaceDetail: BlockSurfaceDetail, buildOverview?: BuildOverview,
    startup?: { context: WebGL2RenderingContext; atlas: BlockAtlas }) {
    const context = startup?.context ?? Renderer.context(canvas)
    this.gl = new WebGLRenderer({ canvas, context, antialias: false })
    skipDarkPointLights()
    this.terrainLighting.uniforms.terrainPointWeights.value = this.fire.slots.weights
    this.gl.toneMapping = ACESFilmicToneMapping
    if (startup) {
      this.mobs.onEnter = model => this.arrivals.add(model)
      this.terrainLighting.runInBackground()
      this.startup = new RenderStartup(this.gl, this.scene, this.camera)
      canvas.addEventListener('webglcontextrestored', () => this.startup?.reset())
    }
    const atlas = startup?.atlas ?? makeAtlas()
    this.blockTextures = new BlockTextureAtlas(atlas)
    this.millDrives = new MillDrives(this.blockTextures)
    this.linerWorks = new LinerWorks(this.blockTextures)
    const torches = new HandTorchModels()
    this.heldItem = new HeldItem(torches, this.blockTextures)
    this.avatars = new Avatars(torches)
    this.fights = new FightScene(this.mobs, this.avatars, this.camera, {
      flash: (at, flash) => this.fire.flare(at, flash), tremble: (at, strength) => this.onTremble?.(at, strength),
    })
    const map = this.blockTextures.color
    this.charges = new PrimedCharges(map)
    this.alpineRock = new AlpineRockPalette(atlas.palette)
    this.distantTerrain = new DistantTerrain(this.alpineRock, map, this.voyageFade, this.detail, this.snow, this.terrainFog, buildOverview)
    this.icon = makeIcons(atlas.image)
    this.ocean = new OceanRenderer(this.water, atlas.image)
    for (const surface of this.ocean.water) this.reflection.add(surface)
    const base = {
      map, emissiveMap: this.blockTextures.light, emissive: 0xffffff, emissiveIntensity: 1.1,
      alphaTest: .5, vertexColors: true,
    }
    this.cracks = new BlockCracks(base.map, surface => new TerrainGeometry(surface), () => this.campfires.miningGeometry())
    this.passageShip = new PassageShip(new MeshLambertMaterial(base), this.water)
    this.reflection.add(this.passageShip.basin)
    this.simpleLand = new MeshLambertMaterial(base)
    this.previewLand = new MeshLambertMaterial({ map, alphaTest: .5, vertexColors: true })
    this.alpineRock.apply(this.previewLand)
    applySkylight(this.previewLand)
    this.terrainFog.apply(this.previewLand)
    this.snow.apply(this.previewLand, 'voxel')
    this.blockSurfaceDetail.apply(this.previewLand, false)
    this.precipitation.fireflies.apply(this.previewLand)
    this.detailedLand = new MeshStandardMaterial({
      ...base, roughness: 1, metalness: 0, normalMap: this.blockTextures.normal,
    })
    const warmGeometry = new BufferGeometry()
    this.previewSample = new Mesh(warmGeometry, this.previewLand)
    this.simpleSample = new Mesh(warmGeometry, this.simpleLand)
    this.detailedSample = new Mesh(warmGeometry, this.detailedLand)
    for (const land of [this.simpleLand, this.detailedLand]) {
      animateLava(land, this.atmosphere.clock, this.riftLava)
      animateFurnaceFire(land, this.atmosphere.clock)
      this.alpineRock.apply(land)
      applyGroundRain(land, this.precipitation.ground, this.atmosphere, this.groundWetness)
      applyWaterLighting(land, this.underwater, this.atmosphere)
      applySkylight(land)
      this.terrainLighting.apply(land)
      this.terrainFog.apply(land, true, true)
      this.voyageFade.apply(land)
      this.distantTerrain.ground.apply(land, true)
      this.snow.apply(land, 'voxel')
      this.distantTerrain.ground.rayShadows.apply(land, 'voxel')
      this.blockSurfaceDetail.apply(land, land === this.detailedLand)
      this.precipitation.fireflies.apply(land)
    }
    this.environmentLighting.apply(this.detailedLand)
    this.screenReflections.apply(this.detailedLand)
    this.parallax.apply(this.detailedLand)
    applySkylight(this.glass)
    this.terrainLighting.apply(this.glass)
    this.terrainFog.apply(this.glass, true, true)
    this.voyageFade.apply(this.glass)
    this.camera.rotation.order = 'YXZ'
    this.camera.layers.enable(WATER_LAYER)
    this.camera.layers.enable(OVERLAY_LAYER)
    this.camera.layers.enable(UNMIRRORED_LAYER)
    this.lighting.sun.shadow.camera.layers.enable(UNMIRRORED_LAYER)
    this.scene.fog = this.fog
    this.particles.object.layers.set(OVERLAY_LAYER)
    this.fire.object.layers.set(OVERLAY_LAYER)
    this.distantLights.object.layers.set(OVERLAY_LAYER)
    const { sun, ambient } = this.lighting
    this.scene.add(this.sky, this.terrain, this.distantTerrain.object, this.ocean.object, sun, sun.target, ambient,
      ...this.selection.lines, ...this.placement.lines, ...this.cracks.meshes, this.particles.object, this.fire.object, this.clouds.object,
      this.distantLights.object, ...this.fire.lights,
      this.avatars.object, this.npcs.object, this.unicorns.object, this.mobs.object, this.fights.effects.object, this.charges.object, this.boat.object, this.passageShip.object, this.passageShip.basin, this.metro.object, this.cableCars.object,
      ...this.precipitation.meshes, ...this.wonders.meshes)
  }

  get engine(): 'webgpu' | 'webgl' { return this.gpu ? 'webgpu' : 'webgl' }
  get nativeTerrain() { return Boolean(this.gpu?.native) }
  get webGpuDevice() { return this.gpu?.device }
  get output() { return this.gpu?.canvas ?? this.canvas }

  /** Keep the running WebGL renderer available until the new backend is ready. */
  async useWebGpu(failed: (error: unknown) => void, options?: WebGpuOptions) {
    if (this.gpu) return
    const { WebGpuView } = await import('./webgpu/view')
    this.gpu = await WebGpuView.create(this.canvas, {
      ...options,
      scene: this.scene, atmosphere: this.atmosphere, cracks: this.cracks, terrainLighting: this.terrainLighting,
      fog: this.terrainFog.uniforms, voyageVisibility: this.voyageFade.landShare,
      groundMist: this.groundMist, clouds: this.clouds, precipitation: this.precipitation, wonders: this.wonders,
      fire: this.fire, distantLights: this.distantLights, snow: this.snow, wetness: this.groundWetness,
      underwater: this.underwater, detail: this.blockSurfaceDetail, rift: this.riftLava,
      atlas: this.blockTextures, sun: this.lighting.sun, reflection: this.reflection,
      sections: this.landSections.visible,
      isDetailed: () => this.previewRadius === undefined && activeShader(this.graphics) === 'pbr',
      land: [this.simpleLand, this.previewLand], detailedLand: this.detailedLand, glass: this.glass,
      sky: this.sky, water: this.water, ocean: this.ocean.object, distant: this.distantTerrain,
    }, failed)
    this.landSections.setNative(this.gpu.native)
    this.post.release()
    this.imageAntialiasing.resize(false, 1, 1)
    this.environmentLighting.configure(false)
    this.lighting.releaseMap()
    this.reflection.resize(false, 1, 1)
    this.resize(this.graphics, this.detailRadius / SIZE)
  }

  useWebGl() {
    const gpu = this.gpu
    if (!gpu) return
    this.gpu = undefined
    this.landSections.setNative()
    gpu.dispose()
    this.resize(this.graphics, this.detailRadius / SIZE)
  }

  /**
   * Whether every pass that draws the loaded scene, the world target (the HDR target or the canvas) and the water
   * mirror, has its shaders, so the first visible frames never wait for the GPU driver. Call it each frame once the
   * scene is complete; after it is true, frames draw without asking again.
   */
  warmShaders() {
    if (!this.gpu && !this.shaders.open()) return false
    this.covered = false
    return true
  }

  /** Start linking the scene and the active land material for the world target, then the scene for the mirror. */
  private compileScene() {
    const previous = this.gl.getRenderTarget()
    const land = activeShader(this.graphics) === 'pbr' ? this.detailedSample : this.simpleSample
    const restoreWeather = this.revealWeather()
    try {
      this.gl.setRenderTarget(this.post.worldTarget)
      this.gl.compile(this.scene, this.camera)
      this.gl.compile(land, this.camera, this.scene)
    } finally {
      this.gl.setRenderTarget(previous)
      restoreWeather()
    }
    this.reflection.compile(this.gl, this.scene)
  }

  /** Show the hidden weather particle layers so a warm-up compiles them; returns how to hide them again. */
  private revealWeather() {
    const hidden = [...this.precipitation.meshes, ...this.wonders.meshes].filter(mesh => !mesh.visible)
    for (const mesh of hidden) mesh.visible = true
    return () => { for (const mesh of hidden) mesh.visible = false }
  }

  /** Point lights to light the scene with: the graphics setting, capped by what this GPU's shaders can hold. */
  private get lightBudget() {
    if (this.gpu) return lightSetup(this.graphics).count
    return Math.min(lightSetup(this.graphics).count, supportedPointLights(this.gl.capabilities.maxFragmentUniforms))
  }

  get stats() {
    const info = (this.gpu?.renderer ?? this.gl).info
    return { engine: this.engine, triangles: info.render.triangles, calls: this.gpu?.renderer.info.render.drawCalls ?? this.gl.info.render.calls,
      geometries: info.memory.geometries, width: this.output.width, height: this.output.height,
      textures: info.memory.textures, programs: this.gpu ? 0 : this.gl.info.programs?.length ?? 0,
      shadows: this.renderedShadows, reflection: this.renderedReflection, mirror: this.activeReflection.drawn, overviewWork: this.overviewWork,
      shader: this.nativeTerrain ? 'WGSL + TSL' : this.gpu ? 'TSL' : activeShader(this.graphics),
      rayShadows: this.distantTerrain.ground.rayShadows.active,
      imageLook: this.graphics.imageLook, antialiasing: this.gpu?.post.antialiasing ?? this.imageAntialiasing.active, textureResolution: this.blockTextures.resolution,
      detailTextureResolution: this.blockSurfaceDetail.resolution,
      hires: this.blockSurfaceDetail.highResolution, detailPending: this.blockSurfaceDetail.pending,
      weatherQuality: activeWeather(this.graphics), weatherParticles: this.precipitation.count + this.wonders.count,
      post: (this.gpu?.post ?? this.post).ran.join(' '), renderTimes: this.renderTimes, startupStage: this.gpu ? undefined : this.startup?.stage,
      surveyMs: this.distantTerrain.surveyTime, shaderWarmupMs: this.gpu ? 0 : this.shaders.waitedMs }
  }

  resize(graphics: GraphicsSettings, distance: number) {
    const width = Math.max(1, this.canvas.clientWidth)
    const height = Math.max(1, this.canvas.clientHeight)
    const { quality, shader, textureFilter } = graphics
    const ratio = renderPixelRatio(graphics, width, height, devicePixelRatio)
    const renderer = this.gpu?.renderer ?? this.gl
    if (ratio !== renderer.getPixelRatio()) renderer.setPixelRatio(ratio)
    if (this.output.width !== Math.floor(width * ratio) || this.output.height !== Math.floor(height * ratio)) {
      renderer.setSize(width, height, false)
    }
    this.detailRadius = distance * SIZE
    this.fogNear = Math.max(17, this.detailRadius - 21)
    this.fogFar = this.detailRadius + 10
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    const previous = this.graphics
    this.graphics = readGraphics(graphics)
    const changed = previous.quality !== quality || previous.shader !== shader ||
      shadowSetup(previous).size > 0 !== shadowSetup(this.graphics).size > 0
    if (changed) this.landSections.restyle()
    const { field } = lightSetup(this.graphics)
    this.terrainLighting.configure(field.width, field.height, field.outdoors)
    this.fire.spreadOverAreas(!field.outdoors)
    this.fire.reserve(this.lightBudget)
    const { textureQuality } = this.graphics
    const maxSize = this.gpu?.device.limits.maxTextureDimension2D ?? this.gl.capabilities.maxTextureSize
    if (this.blockTextures.select(textureQuality, maxSize)) this.startup?.reset()
    const anisotropy = Math.min(textureFilter, this.gl.capabilities.getMaxAnisotropy()) || 1
    this.blockSurfaceDetail.select(detailResolution(textureQuality, maxSize), anisotropy, highResolution(textureQuality))
    const { color, normal } = this.blockTextures
    for (const texture of [color, normal]) {
      if (texture.anisotropy === anisotropy) continue
      texture.anisotropy = anisotropy
      texture.needsUpdate = true
    }
    if (this.gpu) {
      this.gpu.configure(this.graphics)
    } else {
      this.gl.toneMapping = toneMapping[this.graphics.imageLook]
      this.gl.toneMappingExposure = 2 ** this.graphics.exposure
      this.post.configure(this.gl, this.graphics, this.scene, this.camera, this.canvas.width, this.canvas.height,
        this.gl.getPixelRatio())
      this.terrainFog.separateSurface(this.post.active)
      this.imageAntialiasing.resize(useAntialiasing(this.graphics) && !this.post.active, this.canvas.width, this.canvas.height)
      this.configureMaterialEffects()
    }
    this.configurePasses()
  }

  /** The drawing buffer size the canvas would get with `settings` at its current CSS size. */
  renderSize(settings: GraphicsSettings) {
    return renderSize(settings, Math.max(1, this.canvas.clientWidth), Math.max(1, this.canvas.clientHeight), devicePixelRatio)
  }

  /** Prefer the active adapter name, falling back to the WebGL chip when the browser hides it. */
  get gpuName() {
    const model = this.webGpuDevice?.adapterInfo?.description
    if (model) return model
    const context = this.gl.getContext()
    const info = context.getExtension('WEBGL_debug_renderer_info')
    return String(context.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : context.RENDERER) ?? '')
  }

  /** Time the active device after shader warm-up, restoring the profile even when a device is lost. */
  async measureFrames(settings: GraphicsSettings, distance: number, draw: () => void, frames = 8, warmup = 3) {
    const previous = this.graphics
    const queue = this.webGpuDevice?.queue
    const context = this.gl.getContext()
    const pixel = new Uint8Array(4)
    try {
      this.resize(settings, distance)
      let started = 0
      for (let i = -warmup; i < frames; i++) {
        if (i === 0) started = performance.now()
        draw()
        if (queue) {
          await queue.onSubmittedWorkDone()
          if (this.webGpuDevice?.queue !== queue) throw new Error('WebGPU-Messung unterbrochen.')
        } else context.readPixels(0, 0, 1, 1, context.RGBA, context.UNSIGNED_BYTE, pixel)
      }
      return (performance.now() - started) / frames
    } finally {
      this.resize(previous, distance)
    }
  }

  /**
   * Render one frame with `settings` (usually the photo settings) through `draw` and return it as a PNG. The canvas
   * returns to the previous settings right after; the snapshot is taken before that.
   */
  capturePhoto(settings: GraphicsSettings, distance: number, draw: () => void) {
    const previous = this.graphics
    this.resize(settings, distance)
    draw()
    const photo = new Promise<Blob | null>(resolve => this.output.toBlob(resolve, 'image/png'))
    this.resize(previous, distance)
    return photo
  }

  /** The detailed material supports PBR features. Screen reflections also require a post-processing pass. */
  private configureMaterialEffects() {
    const effects = resolveEffects(this.graphics)
    const pbr = activeShader(this.graphics) === 'pbr'
    this.environmentLighting.configure(effects.environmentLighting === 'on')
    this.screenReflections.set(pbr && this.post.active && effects.screenReflections === 'on')
    this.parallax.set(pbr && effects.parallax === 'on')
  }

  private get activeReflection() { return this.gpu?.reflection ?? this.reflection }

  private configurePasses() {
    const { reflectionWidth } = graphicsProfiles[this.graphics.quality]
    const shadow = shadowSetup(this.graphics)
    const playingWorld = this.previewRadius === undefined
    const shade = shadow.size > 0 && playingWorld
    this.gl.shadowMap.enabled = !this.gpu && shade
    this.gl.shadowMap.autoUpdate = false
    this.lighting.configure(shade, Math.max(32, Math.min(MAX_SHADOW_RADIUS, this.detailRadius / SIZE * 13.5)), shadow.size || undefined,
      shadow.radius || undefined)
    this.activeReflection.resize(shade, this.output.width, this.output.height, reflectionWidth)
    this.distantTerrain.ground.rayShadows.configure(playingWorld && this.graphics.rayTracing)
  }

  private get detailedEffects() { return this.graphics.quality !== 'reduced' }

  setColumn(x: number, z: number, sections: readonly SectionMesh[]) {
    this.removeColumn(x, z, false)
    this.distantTerrain.setColumn(x, z, true, sections.some(section => section.openSea))
    this.appendColumn(x, z, sections)
  }

  appendColumn(x: number, z: number, sections: readonly SectionMesh[]) {
    if (!sections.length) return
    const key = columnKey(x, z)
    let column = this.columns.get(key)
    if (!column) {
      column = new TerrainColumn(x, z)
      this.columns.set(key, column)
      this.ocean.invalidateColumns()
    }
    for (const section of sections) {
      const layer = column.addLayer(section)
      if (section.land) this.landSections.add(column, layer, section.land)
      if (section.glass) {
        const pane = new Mesh(new TerrainGeometry(section.glass), this.glass)
        layer.add(pane)
      }
      if (section.water) {
        const surface = new TerrainGeometry(section.water)
        if (section.y <= WATER_PLANE && WATER_PLANE < section.y + SIZE) {
          surface.boundingSphere!.radius += SEA_WAVE_HEIGHT
          surface.boundingBox!.min.y -= SEA_WAVE_HEIGHT
          surface.boundingBox!.max.y += SEA_WAVE_HEIGHT
        }
        const mesh = new Mesh(surface, this.water)
        if (section.openSea) {
          this.openSeaMeshes.add(mesh)
          mesh.visible = !this.commonSea
        }
        mesh.layers.set(WATER_LAYER)
        if (section.y <= WATER_PLANE && WATER_PLANE < section.y + SIZE) this.reflection.add(mesh)
        layer.add(mesh)
      }
      if (section.grass) {
        const blades = this.grass.create(section.grass)
        blades.layers.set(UNMIRRORED_LAYER)
        layer.add(blades)
      }
      if (section.millDrives) for (const model of this.millDrives.create(section.millDrives)) layer.add(model)
      if (section.linerWorks) for (const model of this.linerWorks.create(section.linerWorks)) layer.add(model)
      if (section.campfires) {
        for (const model of this.campfires.create(section.campfires)) {
          layer.add(model)
        }
      }
      hideBelowMirror(layer)
    }
    column.updateVisibility(this.detail, this.terrain)
    column.updateMatrixWorld(true)
    this.invalidateShadowsAt(column)
  }

  removeColumn(x: number, z: number, unload = true) {
    if (unload) this.distantTerrain.setColumn(x, z, false)
    const key = columnKey(x, z)
    const column = this.columns.get(key)
    if (!column) return
    for (const layer of column.children) {
      this.landSections.remove(layer)
      for (const child of layer.children as Mesh[]) {
        this.openSeaMeshes.delete(child)
        this.reflection.remove(child)
        this.grass.remove(child)
        this.millDrives.remove(child)
        this.linerWorks.remove(child)
        if (child instanceof InstancedMesh) child.dispose()
        else child.geometry.dispose()
      }
    }
    this.terrain.remove(column)
    this.columns.delete(key)
    this.ocean.invalidateColumns()
    this.invalidateShadowsAt(column)
  }

  /** Redraw the sun's shadow map only when a changed column reaches into the volume it was drawn from. */
  private invalidateShadowsAt(column: Group) {
    const { x, z } = column.position
    this.columnBounds.makeEmpty()
    for (const { position: { y } } of column.children) {
      this.columnBounds.expandByPoint(this.columnCorner.set(x, y, z))
      this.columnBounds.expandByPoint(this.columnCorner.set(x + SIZE, y + SIZE, z + SIZE))
    }
    if (this.columnBounds.isEmpty()) return
    this.lighting.invalidateWithin(this.columnBounds)
  }

  mark(target?: Pick<Hit, 'cell' | 'block'>, place?: { cell: Vec3; block: number; allowed: boolean }, read?: BlockReader, mining = 0) {
    this.selection.mark(target, read)
    this.cracks.mark(target, mining, read)
    if (place) {
      this.placement.mark(place, read)
      this.placement.color(place.allowed ? 0x94ffe2 : 0xff8f79)
    } else this.placement.mark()
  }

  swingHeldItem(now: number) { return this.heldItem.strike(now) }

  resetHeldItem() { this.heldItem.reset() }

  /** Draw the first-person hand with its item; `bite` is the progress of a bite while eating. */
  renderHeldItem(id: number, avatar: Avatar, now: number, elapsed: number, walkingSpeed: number, offhandTorch?: number, bite?: number) {
    const local = this.fire.illuminationAt(this.camera.position)
    this.heldItem.render(this.gpu?.renderer ?? this.gl, id, avatar, this.camera.aspect, now, this.atmosphere.daylight.value,
      this.underwater.active.value, Math.min(1, this.underwater.skyOpen.value + local + (offhandTorch === undefined ? 0 : .7)),
      elapsed, walkingSpeed, offhandTorch, bite, this.fights.drawn)
  }

  updateFireSources(world: World, fire: Fires) {
    const previous = this.lightSourceState
    if (previous?.world !== world || previous.fire !== fire || previous.voxels !== world.voxelRevision ||
      previous.flames !== fire.lightRevision) {
      const sources = fire.sources()
      this.fire.update(sources)
      this.terrainLighting.setSources(world, [...sources, ...this.lavaGlow.sources(world)])
      this.lightSourceState = { world, fire, voxels: world.voxelRevision, flames: fire.lightRevision }
    } else this.fire.refreshView()
    this.distantLights.update(world, fire)
  }

  clearFireSources() {
    this.lightSourceState = undefined
    this.fire.update([])
    this.terrainLighting.setSources()
    this.distantLights.clear()
  }

  setPeers(peers: readonly Peer[]) {
    this.peers = peers
    this.avatars.sync(peers)
  }

  setNpcs(figures: readonly NpcFigure[]) { this.npcs.sync(figures) }

  /** Light the surroundings of a blast at `location` with a short flash. */
  flare(location: Vec3) { this.fire.flare(location) }

  /** Show the name tag of the NPC the player aims at, or none. */
  focusNpc(id?: number) { this.npcs.focus(id) }

  /** Show quest marks above the heads of the NPCs in `marks`. */
  setQuestMarks(marks: ReadonlyMap<number, QuestMark>) { this.npcs.mark(marks) }

  /** Narrow the view by `zoom`, as in a dialogue that moves close to the speaker; 1 is the normal field of view. */
  setViewZoom(zoom: number) {
    if (this.camera.zoom === zoom) return
    this.camera.zoom = zoom
    this.camera.updateProjectionMatrix()
  }

  /** Show a line an NPC says in a speech bubble above it. */
  npcSay(id: number, text: string) { this.npcs.say(id, text) }

  private carriedTorches(world: World | undefined, local: Pose | undefined, focus: Vec3, animation: number) {
    const positions: Vec3[] = []
    if (world && !this.voyage) {
      const own = local && carriedTorchPosition(world, local)
      if (own) positions.push(own)
      const nearest = this.peers.filter(peer => peer.offhandTorch !== undefined).map(({ pose }) => ({ pose,
        distance: pose.position.reduce((sum, value, axis) => sum + (value - focus[axis]) ** 2, 0),
      })).filter(({ distance }) => distance < (CARRIED_TORCH_REACH * 2) ** 2).sort((a, b) => a.distance - b.distance)
      for (const { pose } of nearest) {
        if (positions.length === MAX_CARRIED_TORCHES) break
        const position = carriedTorchPosition(world, pose)
        if (position) positions.push(position)
      }
    }
    this.terrainLighting.carried.set(positions, animation)
  }

  /** Show Wegmenschen as the painted hero figures instead of the modular figures. */
  useHeroFigures(enabled: boolean) { this.avatars.useHeroFigures(enabled) }

  setLocalAvatar(frame?: AvatarFrame, firstPerson = false) {
    this.avatars.setLocal(frame, firstPerson)
  }

  setMetro(network?: MetroNetwork) { this.metro.setNetwork(network) }

  setCablewaySource(world?: World) {
    this.cablewayWorld = world
  }

  setIsland(world?: World, previewRadius?: number) {
    this.clouds.clearStreets()
    this.unicorns.setWorld(world)
    this.setMetro()
    this.setCablewaySource(world)
    const changed = this.previewRadius !== previewRadius
    this.previewRadius = previewRadius
    if (changed) {
      this.configurePasses()
      this.landSections.restyle()
    }
    this.presented = !world
    this.covered = Boolean(this.startup) && !this.voyage
    this.shaders.reset()
    this.backdropVisible = false
    this.activeReflection.invalidate()
    this.lighting.invalidate()
    this.distantTerrain.setSource(world)
  }

  get islandPrepared() { return !this.distantTerrain.preparing }
  get islandPresented() { return this.presented }
  get hasIslandBackdrop() { return this.backdropVisible }

  setLodQuality(quality: LodQuality) { this.distantTerrain.setQuality(quality) }

  /** Hand over the model of the liner that puts to sea on a passage, or lay it up again. */
  setLinerModel(model?: LinerModel) { this.passageShip.launch(model) }

  setVoyage(view?: LinerCrossing, avatar?: Avatar) {
    if (view) this.clouds.clearStreets()
    if (view?.seaFrame && !this.voyage?.seaFrame) this.activeReflection.invalidate()
    this.voyage = view && avatar ? { ...view, avatar } : undefined
  }

  setMooring(position: Vec3, heading = 0) {
    this.boat.mooring = position
    this.boat.mooringHeading = heading
  }

  project(point: Vec3): [number, number] {
    const { x, y } = this.projected.set(...point).project(this.camera)
    return [(x + 1) * 50, (1 - y) * 50]
  }

  /** Where `point` appears on the screen, in percent of its width and height; undefined behind the camera. */
  onScreen(point: Vec3): [number, number] | undefined {
    const { x, y, z } = this.projected.set(...point).project(this.camera)
    if (z < -1 || z > 1) return
    return [(x + 1) * 50, (1 - y) * 50]
  }

  prepareStartup() {
    if (this.gpu || !this.startup) return true
    const costs = this.renderTimes
    costs.startup = 0
    const preview = this.previewRadius !== undefined
    const detailed = !preview && activeShader(this.graphics) === 'pbr'
    const land = preview ? 'preview' : detailed ? 'pbr' : 'classic'
    const rays = !preview && this.graphics.rayTracing ? '-rays' : ''
    const target = this.post.active ? '-hdr' : this.imageAntialiasing.active ? '-fxaa' : ''
    const mode = `${land}${rays}-${this.graphics.imageLook}${target}`
    if (this.startup.ready(mode)) return true
    const started = performance.now()
    const canvas = this.gl.getRenderTarget()
    this.gl.setRenderTarget(this.post.worldTarget)
    let ready: boolean
    try {
      ready = this.startup.advance(mode, [
        { label: 'Farbtextur', texture: this.blockTextures.color },
        { label: 'Himmel', object: this.sky },
        { label: 'Wolkentextur', texture: this.clouds.texture },
        { label: 'Wolkenvolumen', object: this.clouds.sample },
        { label: 'Wasser', object: this.ocean.water[0] },
        ...(!preview ? [{ label: 'Leuchttextur', texture: this.blockTextures.light }] : []),
        ...(detailed ? [{ label: 'Relief- und Rauheitstextur', texture: this.blockTextures.normal }] : []),
        { label: 'Voxel-Material', object: preview ? this.previewSample : detailed ? this.detailedSample : this.simpleSample },
        ...(this.imageAntialiasing.active ? [{ label: 'Kantenglättung', object: this.imageAntialiasing.quad }] : []),
      ])
    } finally {
      this.gl.setRenderTarget(canvas)
    }
    if (!ready) {
      this.overviewWork = undefined
      this.renderedShadows = this.renderedReflection = false
      Object.assign(costs, { overview: 0, scene: 0, lod: 0, seams: 0, lights: 0, effects: 0, reflection: 0, draw: 0, antialiasing: 0, post: 0 })
      costs.startup = performance.now() - started
    }
    return ready
  }

  render(eye: Vec3, yaw: number, pitch: number, time: number, animation: number, submerged: boolean,
    elapsed = 0, weather: WeatherFrame = clearWeather, world?: World, environment?: IslandMoment, lightFocus = eye,
    drawEquipment?: () => void, localTorch?: Pose) {
    if (!this.prepareStartup()) return false
    const costs = this.renderTimes
    let mark = performance.now()
    this.overviewWork = this.distantTerrain.prepareFrame()
    let stamp = performance.now()
    costs.overview = stamp - mark
    mark = stamp
    this.millDrives.update(animation)
    const effectsTime = environment?.weatherTime ?? animation
    const [windEast, windSouth] = environment?.windTravel ?? [weather.east * animation, weather.south * animation]
    const angle = time / DAY_LENGTH * Math.PI * 2
    const lunar = Boolean(world?.terrain.moon)
    this.particles.gravity = this.avatars.gravity = world?.terrain.gravity ?? 1
    const altitude = this.voyage?.rocket?.space ?? 0
    const space = lunar ? 1 : altitude
    if (lunar) this.direction.set(Math.cos(angle), .56 + .4 * Math.sin(angle), .52).normalize()
    else this.direction.set(Math.cos(angle) * .73, Math.sin(angle), -.54).normalize()
    if (altitude) this.direction.lerp(this.orbitalLight, altitude).normalize()
    const daylight = Math.min(1, Math.max(0, (this.direction.y + .16) * 2.35))
    const dusk = Math.max(0, 1 - Math.abs(this.direction.y) * 4.8) * .55
    const air = this.atmosphere
    const weatherProfile = weatherProfiles[activeWeather(this.graphics)]
    air.weatherDetail.value = weatherProfile.detail
    air.weatherAnimation.value = animation
    const sky = weather.sky
    const eclipse = sky.effect === 'eclipse' ? sky.strength : 0
    air.solarVeil.value = eclipse
    const land = this.voyage?.land ?? 1
    const biome = world?.terrain.biome
    this.alpineRock.uniforms.alpineRockActive.value = biome === 'alpen'
    this.look.update(lunar ? undefined : biome, land)
    const seaMist = this.voyage?.seaMist ?? 0
    const fog = Math.max(this.look.fogDensity(weather.fog, eye[1] - WATER_PLANE), seaMist * .88)
    air.sunDirection.value.copy(this.direction)
    const horizon = seaHorizon(eye[1] - WATER_PLANE)
    air.seaHorizon.value = horizon
    air.solarWarmth.value = 1 - MathUtils.smoothstep(this.direction.y, .015, .43)
    air.solarCloudLight.value = MathUtils.smoothstep(this.direction.y, horizon - SUN_DISK_RADIUS, horizon + SUN_DISK_RADIUS)
      * (1 - eclipse) * (1 - Math.max(weather.rain, weather.snow) * .83)
    const turn = this.voyage?.skyTurn ?? 0
    air.skyRotation.value.set(Math.cos(turn), Math.sin(turn))
    air.skyOrigin.value.set(...(this.voyage?.skyOrigin ?? [eye[0], eye[2]]))
    const seaFrame = this.voyage?.seaFrame
    if (seaFrame) this.water.uniforms.seaFrameOffset.value.set(...seaFrame.offset)
    this.water.uniforms.seaFrameBlend.value = seaFrame?.blend ?? 0
    const sea = this.seaMotion.sample(weather, animation, [eye[0], eye[2]], seaFrame)
    const water = this.water.uniforms
    water.seaDirection.value.set(...sea.direction)
    water.seaPhase.value.set(...sea.phase)
    water.seaWindOffset.value.set(...sea.windOffset)
    water.offshoreWindOffset.value.set(...(sea.offshoreWindOffset ?? sea.windOffset))
    water.seaSwell.value = sea.swell
    water.seaChop.value = sea.chop
    water.seaFoaminess.value = sea.foam
    water.seaStorm.value = sea.storm
    // Above the surface, the nearest wave crest has to hide the waves behind it.
    this.water.depthWrite = sea.swell > 0 && !submerged
    this.direction.applyAxisAngle(this.up, turn)
    air.worldSunDirection.value.copy(this.direction)
    air.topColor.value.copy(this.nightTop).lerp(this.dayTop, daylight)
    air.horizon.value.copy(this.nightHorizon).lerp(this.dayHorizon, daylight).lerp(this.dawnHorizon, dusk)
    air.topColor.value.lerp(this.overcastTop, daylight * weather.cloud * .72).multiplyScalar(1 - weather.cloud * .29)
    air.horizon.value.lerp(this.overcastHorizon, daylight * Math.max(fog, weather.cloud * .7))
    this.look.sky(air.topColor.value, air.horizon.value, daylight, fog)
    this.look.coast(water.shoreTint.value)
    this.riftLava.value = world?.terrain.biome === 'rotbruch' ? land : 0
    if (sky.effect === 'sulfurSky') {
      air.topColor.value.lerp(this.eveningViolet, sky.strength * .57)
      air.horizon.value.lerp(this.ashHorizon, sky.strength * .66)
    } else if (sky.effect === 'emberNight') {
      air.horizon.value.lerp(this.emberHorizon, sky.strength * .72)
    }
    air.horizon.value.lerp(this.ashHorizon, (1 - weather.sand) * weather.ash * (.20 + .23 * daylight))
    air.horizon.value.lerp(this.sandHorizon, weather.sand * (.18 + .47 * daylight))
    if (sky.effect === 'sunset' || sky.effect === 'goldSunset') {
      const gold = sky.effect === 'goldSunset'
      air.topColor.value.lerp(gold ? this.eveningAmber : this.eveningViolet, sky.strength * .86)
      air.horizon.value.lerp(gold ? this.eveningGold : this.eveningPeach, sky.strength * .87)
    }
    if (eclipse > 0) {
      air.topColor.value.lerp(this.eclipseSky, eclipse * .92)
      air.horizon.value.lerp(this.eclipseHorizon, eclipse * .83)
    }
    if (space) {
      air.topColor.value.lerp(this.spaceTop, space)
      air.horizon.value.lerp(this.spaceHorizon, space)
    }
    air.daylight.value = daylight * (1 - eclipse * .76)
    air.clock.value = effectsTime
    this.water.uniforms.clock.value = animation
    air.cloudiness.value = weather.cloud
    air.stormFlash.value = weather.flash
    air.weatherMist.value = fog
    air.seaMist.value = seaMist
    air.localHaze.value = this.previewRadius === undefined ? 0 : 1
    air.mistColor.value.copy(air.horizon.value)
    this.look.fogTint(air.mistColor.value, daylight, fog)
    if (weather.lightningBearing !== undefined) {
      air.lightningHeading.value.set(Math.sin(weather.lightningBearing), Math.cos(weather.lightningBearing))
    }
    air.airWind.value.set(weather.east, weather.south)
    air.cloudDrift.value.set(windEast * 3.2, windSouth * 3.2)
    air.rainfall.value = weather.rain
    air.rainbow.value = submerged ? 0 : weather.rainbow
    air.sheetLightning.value = weather.sheet
    air.halo.value = submerged ? 0 : weather.sparkle
    air.ash.value = weather.ash
    air.embers.value = weather.embers
    this.groundWetness.value = world && !submerged ? weather.wetness : 0
    this.snow.cover.value = world && !submerged ? weather.snowCover : 0
    this.snow.detail.value = weatherProfile.detail
    air.starLight.value = sky.stars
    air.skyEffect.value = skyPresets[sky.effect].code
    air.skyStrength.value = sky.strength
    air.skyPriority.value = sky.priority
    air.skyHeading.value.set(Math.sin(sky.bearing), -Math.cos(sky.bearing))
    air.skyVariant.value = sky.variant
    air.moonPhase.value = sky.moonPhase
    const directSun = Math.max(0, this.direction.y) * (1 - weather.cloud * .86) * (1 - eclipse * .87)
    this.distantTerrain.ground.rayShadows.update(this.direction, submerged ? 0 : land * (1 - weather.cloud * .65))
    const x = Math.floor(eye[0]), y = eye[1], z = Math.floor(eye[2])
    const column = world?.skyColumn(x, z)
    const exposure = this.voyage || !world || !column ? 1 :
      skyExposure(column, y) || caveDaylight(world.voxelAt, world.skyColumn, x, y, z)
    this.underwater.update(eye, submerged, daylight, directSun, exposure, world)
    this.fog.color.copy(submerged ? this.underwater.haze : air.mistColor.value)
    this.scene.background = submerged ? this.fog.color : null
    const extended = this.distantTerrain.ready && !submerged
    const waterDepth = submerged ? this.underwater.depth.value : undefined
    const range = this.previewRadius === undefined
      ? viewRange(this.fogNear, this.fogFar, fog, waterDepth, extended ? world?.width ?? WIDTH : undefined,
        Math.max(0, y - WATER_PLANE) * Math.max(0, -Math.sin(pitch)), world?.depth)
      : previewRange(this.previewRadius, this.camera.aspect, this.camera.fov, fog)
    this.voyageFade.land = land
    const emptySea = this.voyage ? weatherRange(110, 560, fog) : range
    this.fog.near = emptySea.near + (range.near - emptySea.near) * land
    this.fog.far = emptySea.far + (range.far - emptySea.far) * land
    const mist = weather.effect.id === 'mist' ? weather.effect.strength : 0
    const groundMist = world && !submerged
      ? Math.max(groundMistStrength(weather.fog) * .58, mist * .75) * this.look.groundMist() : 0
    this.terrainFog.update(this.fog.near, this.fog.far, exposure, submerged, groundMist * .50, windEast, windSouth)
    this.terrainFog.weather(weatherProfile.detail, Math.max(weather.rain * .77, weather.snow * .83, weather.ash))
    const clip = this.voyage ? Math.max(range.clip, 1024) : range.clip
    if (clip !== this.camera.far) {
      this.camera.far = clip
      this.camera.updateProjectionMatrix()
    }
    this.terrain.visible = land > 0
    this.distantTerrain.object.visible = extended && this.terrain.visible
    const rangeChanged = this.detail.update(eye, this.detailRadius, this.distantTerrain.object.visible)
    if (rangeChanged) for (const column of this.columns.values()) column.updateVisibility(this.detail, this.terrain)
    stamp = performance.now()
    costs.scene = stamp - mark
    mark = stamp
    this.distantTerrain.update(animation, eye, this.distantTerrain.object.visible, rangeChanged)
    stamp = performance.now()
    costs.seams = this.distantTerrain.seamTime
    costs.lod = stamp - mark - costs.seams
    mark = stamp
    if (this.commonSea !== this.distantTerrain.object.visible) {
      this.commonSea = this.distantTerrain.object.visible
      for (const mesh of this.openSeaMeshes) mesh.visible = !this.commonSea
    }
    this.water.uniforms.useCoastDepth.value = this.commonSea
    this.water.uniforms.islandSize.value = this.distantTerrain.projection.islandSize.value
    this.water.uniforms.islandOrigin.value = this.distantTerrain.projection.islandOrigin.value
    this.water.uniforms.coastUvScale.value = this.distantTerrain.coastUvScale.value
    this.water.uniforms.coastDepth.value = this.distantTerrain.coastDepth
    this.water.uniforms.chunkCoverage.value = this.distantTerrain.waterMask
    this.camera.position.set(...eye)
    this.camera.rotation.set(pitch, yaw, 0)
    this.camera.updateMatrixWorld()
    this.boat.object.visible = space < 1
    if (this.boat.object.visible) this.boat.update(this.voyage?.boat, animation, sea, eye, seaFrame)
    const station = world?.dock.station
    if (station && !this.rocket) {
      this.rocket = new Rocket()
      this.scene.add(this.rocket.object)
    }
    this.rocket?.update(land || this.voyage?.rocket ? station : undefined, this.voyage?.rocket, animation)
    const mooring = land > 0 ? this.voyage?.mooring : undefined
    const afloat = this.passageShip.update(this.voyage?.liner, mooring, effectsTime, daylight, weather.east, weather.south, seaMist)
    this.voyageFade.moor(mooring?.hull, 1 - afloat)
    this.linerWorks.smoking = afloat < .5
    this.npcs.object.visible = afloat === 0
    if (this.voyage) {
      const { avatar, rider } = this.voyage
      if (rider) this.avatars.setLocal(rider.visible ? { avatar, pose: rider.pose, motion: rider.motion, strike: 0 } : undefined)
      else this.avatars.setLocal({ avatar, pose: this.boat.riderPose, motion: 'Row', strike: 0, rowing: this.boat.rowing })
    }
    this.metro.update(effectsTime, eye, !this.voyage)
    const routes = this.cablewayWorld?.cableways
    if (routes !== this.cableRoutes) {
      this.cableRoutes = routes
      this.cableCars.setLines(routes)
    }
    this.cableCars.update(effectsTime, !this.voyage)
    const metroPassenger = this.metro.passengerPosition(effectsTime)
    this.avatars.update(elapsed, this.camera.position, ride => {
      if (!isCablewayRide(ride)) return metroPassenger(ride)
      const route = this.cableRoutes?.[ride.line]
      if (route) return cablewaySeat(cablewayFrame(route, effectsTime, ride.car), ride.seat)
    })
    this.npcs.hushed = this.fights.drawn !== undefined
    this.npcs.update(elapsed, this.camera.position)
    this.unicorns.update(eye, effectsTime, this.detailRadius, !this.voyage)
    this.mobs.object.visible = this.fights.effects.object.visible = !this.voyage
    if (!this.voyage) {
      this.mobs.update(elapsed, this.camera)
      this.fights.update(elapsed)
    }
    this.charges.update(effectsTime, animation)
    const pixelScale = this.output.height * this.camera.projectionMatrix.elements[5] * .5
    this.distantLights.animate(effectsTime, pixelScale, daylight, land)
    const lightX = Math.floor(lightFocus[0]), lightZ = Math.floor(lightFocus[2])
    const lightRoof = lightX === x && lightZ === z ? column?.roof : world?.skyColumn(lightX, lightZ).roof
    this.fire.animate(effectsTime, pixelScale, this.camera, range.localFar, this.lightBudget,
      lightRoof !== undefined && lightFocus[1] < lightRoof ? world?.read : undefined, lightFocus, weather.wind, air.daylight.value)
    this.carriedTorches(world, localTorch, lightFocus, animation)
    this.terrainLighting.prepare(world, lightFocus, weather.wind, air.daylight.value)
    stamp = performance.now()
    costs.lights = stamp - mark
    mark = stamp
    this.ocean.object.visible = space < 1
    if (this.ocean.object.visible) this.ocean.update(this.camera.position, this.terrain.visible ? this.columns.values() : undefined,
      extended || this.voyage ? clip + SIZE : undefined, this.distantTerrain.object.visible, sea.swell > 0)
    this.grass.update(this.camera.position, effectsTime, daylight, this.detailedEffects, weather.east, weather.south)
    this.linerWorks.update(effectsTime, daylight, weather.east, weather.south)
    const mistSteps = this.detailedEffects ? 6 : 3
    this.clouds.update(eye, weather, weatherProfile.detail, !submerged && space < 1)
    this.groundMist.update(groundMist, windEast, windSouth, mistSteps)
    const volumeSteps = groundMist > .01 ? weatherProfile.volumeSteps : 0
    this.groundMist.volume.update(volumeSteps, exposure)
    const lavaLevel = world?.terrain.rift?.lavaY
    const nearbyLava = land > .05 && (weather.effect.id === 'embers' || weather.embers > .015) &&
      (lavaLevel === undefined || Math.abs(eye[1] - lavaLevel) < 17)
    this.precipitation.update(this.camera.position, effectsTime, animation, windEast, windSouth,
      weather, daylight, this.detailedEffects, weatherProfile, submerged || space === 1, world, groundMist > .01, nearbyLava)
    this.wonders.update(animation, weather, daylight, weatherProfile, Boolean(world && !submerged && space < 1))
    if (space && !this.orbit) {
      this.orbit = new OrbitalSky()
      this.scene.add(this.orbit.object)
    }
    this.orbit?.update(this.camera.position, clip, submerged ? 0 : space)
    this.sky.visible = submerged || space < 1
    this.sky.position.copy(this.camera.position)
    const updateShadow = this.lighting.update(this.camera, this.direction, daylight, animation, weather.cloud, weather.flash)
    this.look.lighting(this.lighting.sun.color, this.lighting.ambient.color, daylight)
    const light = this.lighting.sun
    light.intensity *= 1 - eclipse * .88
    const fogSun = Math.min(1, Math.max(0, this.direction.y) * 4) * (1 - weather.cloud * .90) * (1 - eclipse * .9)
    this.groundMist.volume.light(light, this.direction, fogSun)
    this.lighting.ambient.intensity *= 1 - eclipse * .37
    this.environmentLighting.balance(this.lighting.ambient)
    stamp = performance.now()
    costs.effects = stamp - mark
    if (this.gpu) {
      this.arrivals.reveal()
      try {
        const reflect = this.presented && !submerged && exposure > 0
        const frame = this.postFrame(fogSun, Math.min(1, fog + groundMist), weather, submerged, exposure, animation)
        if (this.gpu.native) this.landSections.refresh(this.terrain)
        const passes = this.gpu.render(this.camera, this.detailRadius, animation, updateShadow, reflect, frame, drawEquipment)
        costs.post = passes.postMs
        this.renderedReflection = passes.reflected
        this.renderedShadows = passes.shaded
        costs.reflection = passes.reflectionMs
      } catch (error) {
        this.gpu.failed(error)
        return false
      }
      costs.antialiasing = costs.startup = 0
      costs.draw = performance.now() - stamp - costs.reflection - costs.post
    } else if (this.holdsFrame()) {
      this.presented ||= this.islandPrepared
      return false
    } else {
      this.arrivals.reveal()
      this.drawWebGl(updateShadow, fogSun, Math.min(1, fog + groundMist), weather, submerged, exposure, animation, drawEquipment)
    }
    this.presented ||= this.islandPrepared
    this.backdropVisible = this.distantTerrain.object.visible && exposure > 0
    return true
  }

  /** Three's type declarations leave out `isReady`, which asks the driver without waiting for it. */
  private get linkedPrograms() { return (this.gl.info.programs ?? []) as unknown as LinkedProgram[] }

  /** Skip loading frames nobody can see yet, and those that would make the driver link shaders one after another. */
  private holdsFrame() { return this.covered && !(this.islandPrepared && this.shaders.open()) }

  /**
   * Draw the WebGL-only light probe, mirror, world and post-processing passes. Draw a missing shadow map even when none
   * is due, because a held loading frame may have used up its turn and WebGL rejects every draw that lacks the map.
   */
  private drawWebGl(updateShadow: boolean, fogSun: number, mist: number, weather: WeatherFrame, submerged: boolean,
    exposure: number, animation: number, drawEquipment?: () => void) {
    const costs = this.renderTimes
    const light = this.lighting.sun
    let mark = performance.now()
    this.environmentLighting.update(this.gl, this.camera.position, animation)
    this.post.history.suspend()
    const shadowMissing = light.castShadow && !light.shadow.map
    const reflection = this.previewRadius !== undefined || !this.presented || submerged || exposure === 0 || shadowMissing
      ? null : this.reflection.capture(this.gl, this.scene, this.camera, this.sky, animation, !updateShadow)
    this.water.uniforms.reflection.value = reflection?.texture ?? null
    this.water.uniforms.useReflection.value = Boolean(reflection)
    this.water.uniforms.reflectionMatrix.value.copy(this.reflection.matrix)
    // A stale reflection can take this frame when motion keeps shadows continuously due.
    const shadowDeferred = updateShadow && reflection?.refreshed
    if (shadowDeferred) this.lighting.invalidate()
    this.renderedReflection = Boolean(reflection?.refreshed)
    this.renderedShadows = shadowMissing || (updateShadow && !shadowDeferred)
    this.gl.shadowMap.needsUpdate = this.renderedShadows
    let stamp = performance.now()
    costs.reflection = stamp - mark
    mark = stamp
    if (this.post.active) this.post.begin(this.gl, this.camera, this.postFrame(fogSun, mist, weather, submerged, exposure, animation))
    this.gl.render(this.scene, this.camera)
    this.post.endWorld(this.gl, this.camera)
    if (drawEquipment) {
      this.post.beginEquipment(this.gl)
      drawEquipment()
    }
    stamp = performance.now()
    costs.draw = stamp - mark
    this.imageAntialiasing.apply(this.gl)
    costs.antialiasing = this.imageAntialiasing.active ? performance.now() - stamp : 0
    mark = performance.now()
    this.post.finish(this.gl)
    costs.post = this.post.active ? performance.now() - mark : 0
  }

  /**
   * Gather the frame state the post passes read: the sun (`sunlight` is the share of direct light reaching the ground),
   * its shadow map, the haze, and rain, frost or water on the lens. Rain only wets the lens under open sky.
   */
  private postFrame(sunlight: number, mist: number, weather: WeatherFrame, submerged: boolean, skyOpen: number,
    time: number): PostFrame {
    const sun = this.postSun
    const light = this.lighting.sun
    sun.direction.copy(this.direction)
    sun.color.copy(light.color).multiplyScalar(Math.min(2, light.intensity * .5))
    sun.strength = sunlight
    const map = light.castShadow ? light.shadow.map?.depthTexture : undefined
    const dry = submerged ? 0 : 1
    return {
      sun, mist, time, wetness: this.groundWetness.value,
      shadow: map ? { map, matrix: light.shadow.matrix } : null,
      lens: { rain: weather.rain * Math.min(1, skyOpen) * dry, frost: Math.max(weather.snow, weather.snowCover * .6) * dry, underwater: 1 - dry },
    }
  }

  private styleLand(mesh: Mesh) {
    const preview = this.previewRadius !== undefined
    const detailed = activeShader(this.graphics) === 'pbr'
    mesh.material = preview ? this.previewLand : detailed ? this.detailedLand : this.simpleLand
    mesh.castShadow = mesh.receiveShadow = !preview && shadowSetup(this.graphics).size > 0
  }
}
