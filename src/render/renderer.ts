import {
  ACESFilmicToneMapping, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, EdgesGeometry, Fog,
  Group, InstancedMesh, LinearFilter, LinearMipmapLinearFilter, LineBasicMaterial, LineSegments, Mesh, MeshLambertMaterial, MeshStandardMaterial,
  PerspectiveCamera, Scene, SRGBColorSpace, Vector3, WebGLRenderer,
} from 'three'
import { SIZE, columnKey } from '../world/grid'
import type { Vec3 } from '../world/grid'
import type { SectionMesh, SurfaceMesh } from '../world/mesher'
import type { FireSource } from '../game/fire'
import type { BoatFrame } from '../game/voyage'
import { Boat } from './boat'
import { CampfireModels } from './campfire'
import { makeAtmosphere, makeSky } from './environment'
import { FireEffects } from './fire-effects'
import { GrassRenderer } from './grass'
import { HeldTool } from './held-tool'
import { OceanRenderer } from './ocean'
import { Particles } from './particles'
import { Avatars } from './avatars'
import type { AvatarFrame } from './avatars'
import type { Peer } from '../multiplayer/protocol'
import { OVERLAY_LAYER, WATER_LAYER, WATER_PLANE, WaterReflection } from './reflection'
import { SkyLighting } from './sun'
import { atlasMipmaps, makeAtlas, makeIcons } from './textures'
import { makeWater } from './water'

export type Quality = 'normal' | 'reduced'
export const DAY_LENGTH = 480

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

function outline(size: number, color: number, opacity: number) {
  const box = new BoxGeometry(size, size, size)
  const edges = new EdgesGeometry(box)
  box.dispose()
  const lines = new LineSegments(edges, new LineBasicMaterial({
    color, transparent: true, opacity, depthWrite: false, toneMapped: false,
  }))
  lines.visible = false
  lines.renderOrder = 2
  lines.layers.set(OVERLAY_LAYER)
  return lines
}

export class Renderer {
  private readonly gl: WebGLRenderer
  private readonly scene = new Scene()
  private readonly camera = new PerspectiveCamera(69, 1, .055, 174)
  private readonly terrain = new Group()
  private readonly columns = new Map<string, Group>()
  private readonly fog = new Fog(0xb7d9d4, 40, 88)
  private readonly lighting = new SkyLighting()
  private readonly atmosphere = makeAtmosphere()
  private readonly sky = makeSky(this.atmosphere)
  private readonly water = makeWater(this.atmosphere)
  private readonly grass = new GrassRenderer()
  private readonly heldTool = new HeldTool()
  private readonly avatars = new Avatars()
  private readonly projected = new Vector3()
  private readonly campfires = new CampfireModels()
  private readonly fire = new FireEffects()
  private readonly reflection = new WaterReflection()
  private readonly ocean: OceanRenderer
  private readonly boat = new Boat()
  private voyage?: BoatFrame
  private readonly detailedLand: MeshStandardMaterial
  private readonly simpleLand: MeshLambertMaterial
  private readonly landMeshes = new Set<Mesh>()
  private readonly selection = outline(1.012, 0xfff1c5, .9)
  private readonly placement = outline(1.02, 0x96ffe4, .66)
  private readonly direction = new Vector3()
  private readonly dayTop = new Color(0x669ed8)
  private readonly nightTop = new Color(0x102449)
  private readonly dayHorizon = new Color(0xbcd6e6)
  private readonly nightHorizon = new Color(0x354961)
  private readonly dawnHorizon = new Color(0xe7a47a)
  private readonly underWater = new Color(0x2592a4)
  private quality: Quality = 'normal'
  private fogNear = 43
  private fogFar = 74
  readonly particles = new Particles()
  readonly icon: (id: number) => string

  constructor(readonly canvas: HTMLCanvasElement) {
    const context = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' })
    if (!context) throw new Error('WebGL2 ist hier nicht verfügbar. Würfelwild benötigt einen Desktopbrowser mit aktivierter Hardwarebeschleunigung.')
    this.gl = new WebGLRenderer({ canvas, context, antialias: false })
    this.gl.toneMapping = ACESFilmicToneMapping
    const atlas = makeAtlas()
    this.icon = makeIcons(atlas.image)
    this.ocean = new OceanRenderer(this.water, atlas.image)
    for (const surface of this.ocean.water) this.reflection.add(surface)
    const base = {
      map: texture(atlas.image), emissiveMap: texture(atlas.light), emissive: 0xffffff, emissiveIntensity: 1.1,
      alphaTest: .5, vertexColors: true,
    }
    this.simpleLand = new MeshLambertMaterial(base)
    this.detailedLand = new MeshStandardMaterial({
      ...base, roughness: 1, metalness: 0, normalMap: texture(atlas.normal, false), roughnessMap: texture(atlas.roughness, false),
    })
    this.camera.rotation.order = 'YXZ'
    this.camera.layers.enable(WATER_LAYER)
    this.camera.layers.enable(OVERLAY_LAYER)
    this.scene.fog = this.fog
    this.particles.object.layers.set(OVERLAY_LAYER)
    this.fire.object.layers.set(OVERLAY_LAYER)
    const { sun, ambient } = this.lighting
    this.scene.add(this.sky, this.terrain, this.ocean.object, sun, sun.target, ambient,
      this.selection, this.placement, this.particles.object, this.fire.object, this.fire.light, this.avatars.object, this.boat.object)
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
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.fogNear = Math.max(17, distance * SIZE - 21)
    this.fogFar = distance * SIZE + 10
    this.gl.shadowMap.enabled = detailed
    this.gl.shadowMap.autoUpdate = false
    this.lighting.configure(detailed, Math.max(32, distance * 13.5))
    this.reflection.resize(detailed, this.canvas.width, this.canvas.height)
    this.sky.material.uniforms.detailed.value = detailed
    if (this.quality === quality) return
    this.quality = quality
    for (const mesh of this.landMeshes) this.styleLand(mesh)
  }

  setColumn(x: number, z: number, sections: readonly SectionMesh[]) {
    this.removeColumn(x, z)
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
        const models = this.campfires.create(section.campfires)
        models.position.y = section.y
        column.add(models)
      }
    }
    this.columns.set(columnKey(x, z), column)
    this.terrain.add(column)
    column.updateMatrixWorld(true)
    this.lighting.invalidate()
  }

  removeColumn(x: number, z: number) {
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

  mark(target?: Vec3, place?: Vec3, allowed = false) {
    this.selection.visible = Boolean(target)
    this.placement.visible = Boolean(place)
    if (target) this.selection.position.set(target[0] + .5, target[1] + .5, target[2] + .5)
    if (place) {
      this.placement.position.set(place[0] + .5, place[1] + .5, place[2] + .5)
      this.placement.material.color.setHex(allowed ? 0x94ffe2 : 0xff8f79)
    }
  }

  strikeTool(now: number) {
    this.heldTool.strike(now)
  }

  renderTool(id: number, now: number, digging: boolean) {
    this.heldTool.render(this.gl, id, this.camera.aspect, now, digging, this.atmosphere.daylight.value)
  }

  setFireSources(sources: readonly FireSource[]) {
    this.fire.update(sources)
  }

  setPeers(peers: readonly Peer[]) {
    this.avatars.sync(peers)
  }

  setLocalAvatar(frame?: AvatarFrame) {
    this.avatars.setLocal(frame)
  }

  setVoyage(frame?: BoatFrame) {
    this.voyage = frame
  }

  project(point: Vec3): [number, number] {
    const { x, y } = this.projected.set(...point).project(this.camera)
    return [(x + 1) * 50, (1 - y) * 50]
  }

  render(eye: Vec3, yaw: number, pitch: number, time: number, animation: number, submerged: boolean, elapsed = 0) {
    const angle = time / DAY_LENGTH * Math.PI * 2
    this.direction.set(Math.cos(angle) * .73, Math.sin(angle), -.54).normalize()
    const daylight = Math.min(1, Math.max(0, (this.direction.y + .16) * 2.35))
    const dusk = Math.max(0, 1 - Math.abs(this.direction.y) * 4.8) * .55
    const air = this.atmosphere
    air.sunDirection.value.copy(this.direction)
    air.topColor.value.copy(this.nightTop).lerp(this.dayTop, daylight)
    air.horizon.value.copy(this.nightHorizon).lerp(this.dayHorizon, daylight).lerp(this.dawnHorizon, dusk)
    air.daylight.value = daylight
    air.clock.value = animation
    this.fog.color.copy(air.horizon.value)
    this.fog.near = submerged ? 3 : this.fogNear
    this.fog.far = submerged ? 23 : this.fogFar
    if (submerged) this.fog.color.lerp(this.underWater, .67)
    this.water.uniforms.fogNear.value = this.fog.near
    this.water.uniforms.fogFar.value = this.fog.far
    this.water.uniforms.fogColor.value.copy(this.fog.color)
    this.camera.position.set(...eye)
    this.camera.rotation.set(pitch, yaw, 0)
    this.camera.updateMatrixWorld()
    this.boat.update(this.voyage, animation)
    this.avatars.update(elapsed, this.camera.position)
    this.fire.animate(animation, this.canvas.height * this.camera.projectionMatrix.elements[5] * .5)
    this.ocean.update(this.camera.position, this.columns.values())
    this.grass.update(this.camera.position, animation, daylight, this.quality === 'normal')
    this.sky.position.copy(this.camera.position)
    const updateShadow = this.lighting.update(this.camera, this.direction, daylight, animation)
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
