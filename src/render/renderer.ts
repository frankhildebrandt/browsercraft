import {
  ACESFilmicToneMapping, BufferAttribute, BufferGeometry, CanvasTexture, Color, Fog,
  Group, InstancedMesh, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshLambertMaterial, MeshStandardMaterial,
  PerspectiveCamera, Scene, SRGBColorSpace, Vector3, WebGLRenderer,
} from 'three'
import { SIZE, WIDTH, chunkOf, columnKey, localOf } from '../world/grid'
import type { BlockReader, Vec3 } from '../world/grid'
import type { Hit } from '../world/raycast'
import type { SectionMesh, SurfaceMesh } from '../world/mesher'
import type { Fires } from '../game/fire'
import type { VoyageView } from '../game/voyage'
import type { IslandMoment } from '../game/island-clock'
import { Boat } from './boat'
import { CampfireModels } from './campfire'
import { DistantLights } from './distant-lights'
import { DistantTerrain } from './distant-terrain'
import { makeAtmosphere, makeSky } from './environment'
import { FireEffects } from './fire-effects'
import { GrassRenderer } from './grass'
import { applyGroundRain } from './ground-rain'
import { HeldItem } from './held-item'
import { animateLava } from './lava'
import { OceanRenderer } from './ocean'
import { Particles } from './particles'
import { Avatars } from './avatars'
import type { AvatarFrame } from './avatars'
import type { Avatar, Peer } from '../multiplayer/protocol'
import { OVERLAY_LAYER, WATER_LAYER, WATER_PLANE, WaterReflection } from './reflection'
import { SkyLighting } from './sun'
import { atlasMipmaps, makeAtlas, makeIcons } from './textures'
import { makeWater } from './water'
import { Precipitation } from './precipitation'
import { clearWeather } from '../world/weather'
import { DAY_LENGTH, skyPresets } from '../world/night-sky'
import type { WeatherFrame } from '../world/weather'
import type { World } from '../world/world'
import type { LodQuality } from '../world/lod-quality'
import { glassMaterial } from './window-glass'
import { BlockOutline } from './block-outline'
import { BlockCracks } from './block-cracks'
import { hideVoxelFaces } from './hide-voxel'
import { UnderwaterView } from './underwater'
import { previewRange, viewRange, weatherRange } from './view-range'
import { applyWaterLighting } from './water-caustics'
import { fadeVoyageLand } from './voyage-fade'

export type Quality = 'normal' | 'reduced'
const MAX_SHADOW_RADIUS = 135

function texture(image: HTMLCanvasElement, color = true) {
  const map = new CanvasTexture(image)
  if (color) map.colorSpace = SRGBColorSpace
  map.magFilter = LinearFilter
  map.minFilter = LinearMipmapLinearFilter
  map.mipmaps = atlasMipmaps(image)
  map.anisotropy = 4
  map.generateMipmaps = false
  return map
}

function geometry(surface: SurfaceMesh) {
  const result = new BufferGeometry()
  result.setAttribute('position', new BufferAttribute(surface.positions, 3))
  result.setAttribute('normal', new BufferAttribute(surface.normals, 3))
  result.setAttribute('color', new BufferAttribute(surface.colors, 3, true))
  result.setAttribute('uv', new BufferAttribute(surface.uv, 2))
  result.setIndex(new BufferAttribute(surface.indices, 1))
  result.computeBoundingSphere()
  return result
}

export class Renderer {
  private readonly gl: WebGLRenderer
  private readonly scene = new Scene()
  private readonly camera = new PerspectiveCamera(69, 1, .055, 174)
  private readonly terrain = new Group()
  private readonly distantTerrain: DistantTerrain
  private readonly columns = new Map<string, Group>()
  private readonly fog = new Fog(0xb7d9d4, 40, 88)
  private readonly lighting = new SkyLighting()
  private readonly atmosphere = makeAtmosphere()
  private readonly underwater = new UnderwaterView()
  private readonly sky = makeSky(this.atmosphere, this.underwater)
  private readonly water = makeWater(this.atmosphere, this.underwater)
  private readonly glass = glassMaterial()
  private readonly grass = new GrassRenderer()
  private readonly precipitation = new Precipitation()
  private readonly groundWetness = { value: 0 }
  private readonly heldItem = new HeldItem()
  private readonly avatars = new Avatars()
  private readonly projected = new Vector3()
  private readonly campfires = new CampfireModels()
  private readonly fire = new FireEffects()
  private readonly distantLights = new DistantLights()
  private readonly reflection = new WaterReflection()
  private readonly ocean: OceanRenderer
  private readonly boat = new Boat()
  private readonly voyageVisibility = { value: 1 }
  private voyage?: VoyageView & { avatar: Avatar }
  private readonly detailedLand: MeshStandardMaterial
  private readonly simpleLand: MeshLambertMaterial
  private readonly landMeshes = new Set<Mesh>()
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
  private quality: Quality = 'normal'
  private fogNear = 43
  private fogFar = 74
  private previewRadius?: number
  readonly particles = new Particles()
  readonly icon: (id: number) => string

  constructor(readonly canvas: HTMLCanvasElement) {
    const context = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' })
    if (!context) throw new Error('WebGL2 ist hier nicht verfügbar. Würfelwild benötigt einen Desktopbrowser mit aktivierter Hardwarebeschleunigung.')
    this.gl = new WebGLRenderer({ canvas, context, antialias: false })
    this.gl.toneMapping = ACESFilmicToneMapping
    const atlas = makeAtlas()
    const map = texture(atlas.image)
    this.distantTerrain = new DistantTerrain(atlas.palette, map, this.voyageVisibility)
    this.icon = makeIcons(atlas.image)
    this.ocean = new OceanRenderer(this.water, atlas.image)
    for (const surface of this.ocean.water) this.reflection.add(surface)
    const base = {
      map, emissiveMap: texture(atlas.light), emissive: 0xffffff, emissiveIntensity: 1.1,
      alphaTest: .5, vertexColors: true,
    }
    this.cracks = new BlockCracks(base.map, geometry, () => this.campfires.miningGeometry())
    this.simpleLand = new MeshLambertMaterial(base)
    this.detailedLand = new MeshStandardMaterial({
      ...base, roughness: 1, metalness: 0, normalMap: texture(atlas.normal, false), roughnessMap: texture(atlas.roughness, false),
    })
    for (const land of [this.simpleLand, this.detailedLand]) {
      animateLava(land, this.atmosphere.clock)
      applyGroundRain(land, this.precipitation.ground, this.atmosphere, this.groundWetness)
      applyWaterLighting(land, this.underwater, this.atmosphere)
      fadeVoyageLand(land, this.voyageVisibility)
    }
    fadeVoyageLand(this.glass, this.voyageVisibility)
    this.camera.rotation.order = 'YXZ'
    this.camera.layers.enable(WATER_LAYER)
    this.camera.layers.enable(OVERLAY_LAYER)
    this.scene.fog = this.fog
    this.particles.object.layers.set(OVERLAY_LAYER)
    this.fire.object.layers.set(OVERLAY_LAYER)
    this.distantLights.object.layers.set(OVERLAY_LAYER)
    const { sun, ambient } = this.lighting
    this.scene.add(this.sky, this.terrain, this.distantTerrain.object, this.ocean.object, sun, sun.target, ambient,
      ...this.selection.lines, ...this.placement.lines, ...this.cracks.meshes, this.particles.object, this.fire.object,
      this.distantLights.object, ...this.fire.lights,
      this.avatars.object, this.boat.object, ...this.precipitation.meshes)
  }

  get stats() {
    return { triangles: this.gl.info.render.triangles, calls: this.gl.info.render.calls,
      geometries: this.gl.info.memory.geometries, width: this.canvas.width, height: this.canvas.height }
  }

  resize(quality: Quality, distance: number) {
    const width = Math.max(1, this.canvas.clientWidth)
    const height = Math.max(1, this.canvas.clientHeight)
    const detailed = quality === 'normal'
    const cap = detailed ? 1 : .62
    this.gl.setPixelRatio(Math.min(devicePixelRatio, cap, 1920 / width, 1080 / height))
    this.gl.setSize(width, height, false)
    this.fogNear = Math.max(17, distance * SIZE - 21)
    this.fogFar = distance * SIZE + 10
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.gl.shadowMap.enabled = detailed
    this.gl.shadowMap.autoUpdate = false
    this.lighting.configure(detailed, Math.max(32, Math.min(MAX_SHADOW_RADIUS, distance * 13.5)))
    this.reflection.resize(detailed, this.canvas.width, this.canvas.height)
    this.sky.material.uniforms.detailed.value = detailed
    if (this.quality === quality) return
    this.quality = quality
    for (const mesh of this.landMeshes) this.styleLand(mesh)
  }

  setColumn(x: number, z: number, sections: readonly SectionMesh[]) {
    this.removeColumn(x, z, false)
    this.distantTerrain.setColumn(x, z, true)
    if (!sections.length) return
    const column = new Group()
    column.position.set(x * SIZE, 0, z * SIZE)
    for (const section of sections) {
      if (section.land) {
        const mesh = new Mesh(geometry(section.land))
        this.styleLand(mesh)
        this.landMeshes.add(mesh)
        mesh.position.y = section.y
        column.add(mesh)
      }
      if (section.glass) {
        const pane = new Mesh(geometry(section.glass), this.glass)
        pane.position.y = section.y
        column.add(pane)
      }
      if (section.water) {
        const surface = geometry(section.water)
        surface.setAttribute('waterDepth', new BufferAttribute(section.water.depth, 1))
        surface.setAttribute('waterFlow', new BufferAttribute(section.water.flow, 3))
        const mesh = new Mesh(surface, this.water)
        mesh.position.y = section.y
        mesh.layers.set(WATER_LAYER)
        if (section.y <= WATER_PLANE && WATER_PLANE < section.y + SIZE) this.reflection.add(mesh)
        column.add(mesh)
      }
      if (section.grass) {
        const blades = this.grass.create(section.grass)
        blades.position.y = section.y
        column.add(blades)
      }
      if (section.campfires) {
        for (const model of this.campfires.create(section.campfires)) {
          model.position.y = section.y
          column.add(model)
        }
      }
    }
    this.columns.set(columnKey(x, z), column)
    this.terrain.add(column)
    column.updateMatrixWorld(true)
    this.lighting.invalidate()
  }

  removeColumn(x: number, z: number, unload = true) {
    if (unload) this.distantTerrain.setColumn(x, z, false)
    const key = columnKey(x, z)
    const column = this.columns.get(key)
    if (!column) return
    for (const child of column.children as Mesh[]) {
      this.landMeshes.delete(child)
      this.reflection.remove(child)
      this.grass.remove(child)
      if (child instanceof InstancedMesh) child.dispose()
      else child.geometry.dispose()
    }
    this.terrain.remove(column)
    this.columns.delete(key)
    this.lighting.invalidate()
  }

  hideBrokenCell([x, y, z]: Vec3) {
    const column = this.columns.get(columnKey(chunkOf(x), chunkOf(z)))
    if (!column) return
    const base = chunkOf(y) * SIZE
    const cell: Vec3 = [localOf(x), localOf(y), localOf(z)]
    for (const child of column.children) {
      if (child.position.y !== base || !(child instanceof Mesh)) continue
      if (child instanceof InstancedMesh) this.campfires.hide(child, cell)
      else hideVoxelFaces(child.geometry, cell)
    }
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

  renderHeldItem(id: number, avatar: Avatar, now: number) {
    this.heldItem.render(this.gl, id, avatar, this.camera.aspect, now, this.atmosphere.daylight.value, this.underwater.active.value)
  }

  updateFireSources(world: World, fire: Fires) {
    this.fire.update(fire.sources())
    this.distantLights.update(world, fire)
  }

  clearFireSources() {
    this.fire.update([])
    this.distantLights.clear()
  }

  setPeers(peers: readonly Peer[]) {
    this.avatars.sync(peers)
  }

  setLocalAvatar(frame?: AvatarFrame) {
    this.avatars.setLocal(frame)
  }

  setIsland(world?: World, previewRadius?: number) {
    this.previewRadius = previewRadius
    this.distantTerrain.setSource(world)
  }

  get islandPrepared() { return !this.distantTerrain.preparing }

  setLodQuality(quality: LodQuality) { this.distantTerrain.setQuality(quality) }

  setVoyage(view?: VoyageView, avatar?: Avatar) {
    if (view?.seaFrame && !this.voyage?.seaFrame) this.reflection.invalidate()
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

  render(eye: Vec3, yaw: number, pitch: number, time: number, animation: number, submerged: boolean,
    elapsed = 0, weather: WeatherFrame = clearWeather, world?: World, environment?: IslandMoment) {
    const effectsTime = environment?.weatherTime ?? animation
    const [windEast, windSouth] = environment?.windTravel ?? [weather.east * animation, weather.south * animation]
    const angle = time / DAY_LENGTH * Math.PI * 2
    this.direction.set(Math.cos(angle) * .73, Math.sin(angle), -.54).normalize()
    const daylight = Math.min(1, Math.max(0, (this.direction.y + .16) * 2.35))
    const dusk = Math.max(0, 1 - Math.abs(this.direction.y) * 4.8) * .55
    const air = this.atmosphere
    const sky = weather.sky
    const seaMist = this.voyage?.seaMist ?? 0
    const fog = Math.max(weather.fog, seaMist * .88)
    air.sunDirection.value.copy(this.direction)
    const turn = this.voyage?.skyTurn ?? 0
    air.skyRotation.value.set(Math.cos(turn), Math.sin(turn))
    air.skyOrigin.value.set(...(this.voyage?.skyOrigin ?? [eye[0], eye[2]]))
    const seaFrame = this.voyage?.seaFrame
    if (seaFrame) this.water.uniforms.seaFrameOffset.value.set(...seaFrame.offset)
    this.water.uniforms.seaFrameBlend.value = seaFrame?.blend ?? 0
    this.direction.applyAxisAngle(this.up, turn)
    air.topColor.value.copy(this.nightTop).lerp(this.dayTop, daylight)
    air.horizon.value.copy(this.nightHorizon).lerp(this.dayHorizon, daylight).lerp(this.dawnHorizon, dusk)
    air.topColor.value.lerp(this.overcastTop, daylight * weather.cloud * .72).multiplyScalar(1 - weather.cloud * .29)
    air.horizon.value.lerp(this.overcastHorizon, daylight * Math.max(fog, weather.cloud * .7))
    if (sky.effect === 'sunset' || sky.effect === 'goldSunset') {
      const gold = sky.effect === 'goldSunset'
      air.topColor.value.lerp(gold ? this.eveningAmber : this.eveningViolet, sky.strength * .86)
      air.horizon.value.lerp(gold ? this.eveningGold : this.eveningPeach, sky.strength * .87)
    }
    air.daylight.value = daylight
    air.clock.value = effectsTime
    this.water.uniforms.clock.value = animation
    air.cloudiness.value = weather.cloud
    air.stormFlash.value = weather.flash
    air.weatherMist.value = fog
    air.seaMist.value = seaMist
    air.localHaze.value = this.previewRadius === undefined ? 0 : 1
    air.mistColor.value.copy(air.horizon.value).lerp(this.overcastHorizon, .34 * fog * daylight)
    if (weather.lightningBearing !== undefined) {
      air.lightningHeading.value.set(Math.sin(weather.lightningBearing), Math.cos(weather.lightningBearing))
    }
    air.airWind.value.set(weather.east, weather.south)
    air.cloudDrift.value.set(windEast * .065, windSouth * .065)
    air.rainfall.value = weather.rain
    this.groundWetness.value = world && !submerged ? weather.wetness : 0
    air.starLight.value = sky.stars
    air.skyEffect.value = skyPresets[sky.effect].code
    air.skyStrength.value = sky.strength
    air.skyPriority.value = sky.priority
    air.skyHeading.value.set(Math.sin(sky.bearing), -Math.cos(sky.bearing))
    air.skyVariant.value = sky.variant
    air.moonPhase.value = sky.moonPhase
    const directSun = Math.max(0, this.direction.y) * (1 - weather.cloud * .86)
    this.underwater.update(eye, submerged, daylight, directSun, world)
    this.fog.color.copy(submerged ? this.underwater.haze : air.mistColor.value)
    this.scene.background = submerged ? this.fog.color : null
    const extended = this.distantTerrain.ready && !submerged
    const waterDepth = submerged ? this.underwater.depth.value : undefined
    const range = this.previewRadius === undefined
      ? viewRange(this.fogNear, this.fogFar, fog, waterDepth, extended ? world?.width ?? WIDTH : undefined)
      : previewRange(this.previewRadius, this.camera.aspect, this.camera.fov, fog)
    const land = this.voyage?.land ?? 1
    this.voyageVisibility.value = land
    const emptySea = this.voyage ? weatherRange(110, 560, fog) : range
    this.fog.near = emptySea.near + (range.near - emptySea.near) * land
    this.fog.far = emptySea.far + (range.far - emptySea.far) * land
    this.water.uniforms.fogNear.value = this.fog.near
    this.water.uniforms.fogFar.value = this.fog.far
    this.water.uniforms.fogColor.value.copy(this.fog.color)
    this.water.uniforms.coastMapWidth.value = world?.width ?? WIDTH
    const clip = this.voyage ? Math.max(range.clip, 1024) : range.clip
    if (clip !== this.camera.far) {
      this.camera.far = clip
      this.camera.updateProjectionMatrix()
    }
    this.terrain.visible = land > 0
    this.distantTerrain.object.visible = extended && this.terrain.visible
    this.distantTerrain.updateConstructions(animation, eye)
    this.water.uniforms.useCoastDepth.value = this.distantTerrain.object.visible
    this.water.uniforms.coastDepth.value = this.distantTerrain.coastDepth
    this.water.uniforms.chunkCoverage.value = this.distantTerrain.chunkMask
    this.camera.position.set(...eye)
    this.camera.rotation.set(pitch, yaw, 0)
    this.camera.updateMatrixWorld()
    const projection = this.camera.projectionMatrix.elements
    this.water.uniforms.waterViewport.value.set(this.canvas.width, this.canvas.height)
    this.water.uniforms.waterProjection.value.set(projection[0], projection[5])
    this.boat.update(this.voyage?.boat, animation)
    if (this.voyage) {
      const { avatar, rider } = this.voyage
      if (rider) this.avatars.setLocal(rider.visible ? { avatar, pose: rider.pose, motion: rider.motion, strike: 0 } : undefined)
      else this.avatars.setLocal({ avatar, pose: this.boat.riderPose, motion: 'Row', strike: 0, rowing: this.boat.rowing })
    }
    this.avatars.update(elapsed, this.camera.position)
    const pixelScale = this.canvas.height * this.camera.projectionMatrix.elements[5] * .5
    this.distantLights.animate(effectsTime, pixelScale, daylight, this.fog.near, this.fog.far, land)
    this.fire.animate(effectsTime, pixelScale, this.camera, range.localNear, range.localFar, this.quality === 'normal')
    this.ocean.update(this.camera.position, this.terrain.visible ? this.columns.values() : [],
      extended || this.voyage ? clip + SIZE : undefined, this.distantTerrain.object.visible)
    this.grass.update(this.camera.position, effectsTime, daylight, this.quality === 'normal', weather.east, weather.south)
    this.precipitation.update(this.camera.position, effectsTime, animation, windEast, windSouth,
      weather, daylight, this.quality === 'normal', submerged, world)
    this.sky.position.copy(this.camera.position)
    const updateShadow = this.lighting.update(this.camera, this.direction, daylight, animation, weather.cloud, weather.flash)
    const light = this.lighting.sun
    const reflection = submerged || (light.castShadow && !light.shadow.map)
      ? null : this.reflection.capture(this.gl, this.scene, this.camera, this.sky, animation)
    this.water.uniforms.reflection.value = reflection
    this.water.uniforms.useReflection.value = Boolean(reflection)
    this.water.uniforms.reflectionMatrix.value.copy(this.reflection.matrix)
    this.gl.shadowMap.needsUpdate = updateShadow
    this.gl.render(this.scene, this.camera)
  }

  private styleLand(mesh: Mesh) {
    const detailed = this.quality === 'normal'
    mesh.material = detailed ? this.detailedLand : this.simpleLand
    mesh.castShadow = mesh.receiveShadow = detailed
  }
}
