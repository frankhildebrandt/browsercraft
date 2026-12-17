import { DataTexture, LinearFilter } from 'three/webgpu'
import type { Mesh, MeshBasicNodeMaterial, Node, PerspectiveCamera, ShaderMaterial, WebGPURenderer } from 'three/webgpu'
import { attribute, cameraPosition, float, mix, normalWorldGeometry, positionWorld, renderGroup, screenCoordinate, smoothstep, uniform, uv, vec3, vec4 } from 'three/tsl'
import { SkyProbe } from 'slop3.js/three/sky-probe'
import { Block } from '../../world/block-ids'
import { OCEAN_SURFACE } from '../../world/ocean'
import { faceTile, Tile } from '../../world/tiles'
import type { BlockSurfaceDetail } from '../block-surface-detail'
import type { DistantTerrain } from '../distant-terrain'
import type { Atmosphere } from '../environment'
import { resolveEffects } from '../graphics-effects'
import { activeShader, textureQualities, type GraphicsSettings } from '../graphics-quality'
import { grassRange } from '../grass'
import type { Precipitation } from '../precipitation'
import type { GroundSnow } from '../ground-snow'
import type { UnderwaterView } from '../underwater'
import type { WebGpuOverview } from './overview'
import { groundColor } from './ground'
import { grain } from './relief'
import { caustics, coating, fireGlow } from './surface-weather'
import { terrainVisibility } from './terrain-rays'
import { fireflyLight } from './weather/fireflies'
import { dataTexture, renderFloat } from 'slop3.js/three/render-uniforms'

export interface SurfaceResources {
  atmosphere: Atmosphere
  sky: Mesh
  water: ShaderMaterial
  underwater: UnderwaterView
  snow: GroundSnow
  precipitation: Precipitation
  wetness: { value: number }
  rift: { value: number }
  distant: DistantTerrain
  detail: BlockSurfaceDetail
}

function placeholder(red = 0) {
  const image = new DataTexture(new Uint8Array([red, 0, 0, 0]), 1, 1)
  image.minFilter = image.magFilter = LinearFilter
  image.needsUpdate = true
  return image
}

/** Keep one shader graph across weather changes, island loads and asynchronous detail texture uploads. */
export class WebGpuSurface {
  extended = false
  readonly parallax = uniform(0).setGroup(renderGroup)
  readonly snow
  readonly fireflyLight
  readonly grassRange = uniform(grassRange(true)).setGroup(renderGroup)
  private readonly probe
  private readonly fallback = {
    heights: placeholder(), albedo: placeholder(), edge: placeholder(), detail: placeholder(), coast: placeholder(255),
  }
  readonly coast = dataTexture(this.fallback.coast)
  readonly heights = dataTexture(this.fallback.heights)
  readonly albedo = dataTexture(this.fallback.albedo)
  readonly edge = dataTexture(this.fallback.edge)
  readonly detail = dataTexture(this.fallback.detail)
  private readonly sun
  private readonly time
  private readonly visibility

  constructor(readonly world: SurfaceResources) {
    this.probe = new SkyProbe(world.sky.geometry, { size: 32, interval: .5 })
    this.probe.enabled = false
    this.sun = uniform(world.atmosphere.worldSunDirection.value).setGroup(renderGroup)
    this.time = renderFloat(() => world.atmosphere.clock.value)
    this.fireflyLight = fireflyLight(world.precipitation)
    this.snow = renderFloat(() => world.snow.cover.value)
    const rays = world.distant.ground.rayShadows
    const map = rays.heightMap
    this.visibility = float(terrainVisibility(positionWorld, this.sun, renderFloat(() => rays.strength),
      renderFloat(() => rays.peak), uniform(map.rayMapOrigin.value).setGroup(renderGroup),
      uniform(map.rayMapSize.value).setGroup(renderGroup), renderFloat(() => map.rayMapSpacing.value),
      this.heights, this.heights))
  }

  get skyTexture() { return this.probe.texture }

  configure(graphics: GraphicsSettings) {
    this.grassRange.value = grassRange(graphics.quality !== 'reduced')
    const effects = resolveEffects(graphics)
    const detailed = activeShader(graphics) === 'pbr'
    this.parallax.value = Number(detailed && effects.parallax === 'on')
    const environment = detailed && effects.environmentLighting === 'on'
    this.probe.enabled = environment
    this.extended = environment || this.parallax.value > 0 || graphics.rayTracing || textureQualities[graphics.textureQuality].detail > 0
  }

  update(renderer: WebGPURenderer, sky: MeshBasicNodeMaterial, camera: PerspectiveCamera, seconds: number) {
    this.coast.value = this.world.water.uniforms.coastDepth.value ?? this.fallback.coast
    this.detail.value = this.world.detail.texture ?? this.fallback.detail
    const { lodElevation, lodAlbedo, lodEdge } = this.world.distant.ground.uniforms
    this.heights.value = lodElevation.value ?? this.fallback.heights
    this.albedo.value = lodAlbedo.value ?? this.fallback.albedo
    this.edge.value = lodEdge.value ?? this.fallback.edge
    this.probe.update(renderer, sky, camera, seconds)
  }

  ground(paint: Node<'vec3'>, exposure: Node<'float'>) {
    const { ground, rockPalette, detailEye } = this.world.distant
    const u = ground.uniforms
    return vec3(groundColor(paint, uv(), positionWorld, exposure, screenCoordinate.xy,
      renderFloat(() => Number(rockPalette.alpineRockActive.value)), dataTexture(rockPalette.alpineRockLookup.value),
      uniform(detailEye).setGroup(renderGroup), renderFloat(() => ground.radius),
      uniform(u.islandOrigin.value).setGroup(renderGroup), uniform(u.islandSize.value).setGroup(renderGroup),
      renderFloat(() => u.lodSpacing.value), dataTexture(u.lodVoxelColors.value), this.heights, this.albedo, this.edge, this.heights))
  }

  sample(coords: Node<'vec2'>, exposure: Node<'float'>, extended: boolean, roughness: Node<'float'> = float(0)) {
    const { snow, wetness, atmosphere, detail, rift } = this.world
    const roof = snow.exposure
    const layer = vec4(coating(positionWorld, normalWorldGeometry, uv(), exposure, this.time,
      renderFloat(() => atmosphere.rainfall.value), renderFloat(() => wetness.value), this.snow,
      uniform(roof.rainOrigin.value).setGroup(renderGroup), dataTexture(roof.rainCeiling.value))).toVar()
    const micro = extended
      ? vec4(grain(coords, renderFloat(() => detail.resolution), roughness, this.detail, this.detail)).toVar() : vec4(0)
    const emission = vec3(fireGlow(uv(), this.time, renderFloat(() => rift.value)))
    const visibility = extended ? mix(1, this.visibility, smoothstep(.3, .4, exposure)) : float(1)
    return { layer, micro, emission, visibility }
  }

  /** Add reflected light after diffuse shading so bright pools remain visible on dark blocks. */
  finish(color: Node<'vec3'>, coat: Node<'vec4'>, exposure: Node<'float'>, normal: Node<'vec3'>, roughness?: Node<'float'>) {
    const { underwater, atmosphere } = this.world
    const grazing = cameraPosition.sub(positionWorld).normalize().dot(normalWorldGeometry).clamp().oneMinus().pow(3.5)
    const gloss = coat.z.mul(grazing.mul(.58).add(.12)).add(coat.y.mul(grazing).mul(.075))
    const reflected = mix(color, uniform(atmosphere.horizon.value).setGroup(renderGroup), gloss)
    const wet = reflected.add(vec3(.19, .25, .30).mul(coat.w))
    const lit = roughness ? wet.add(this.probe.reflection(normal, roughness).mul(exposure)) : wet
    return vec3(caustics(lit, positionWorld, normalWorldGeometry.y, renderFloat(() => underwater.surface.value),
      renderFloat(() => underwater.sunlight.value), renderFloat(() => Number(underwater.active.value)), this.sun, this.time))
  }

  /** Snow replaces the surface colour on exposed slopes. Tree crowns already carry their own snow tint. */
  applyOverview({ terrain, construction, transition, trees }: WebGpuOverview) {
    const shade = this.visibility.mul(.65).add(.35)
    const cover = smoothstep(.42, .9, normalWorldGeometry.y).mul(this.snow)
      .mul(positionWorld.y.greaterThan(OCEAN_SURFACE).select(1, 0))
    const frost = vec3(.76, .84, .9).mul(this.snow.mul(.12).add(.91))
    const retention = smoothstep(.45, .9, attribute<'float'>('snowRetention', 'float'))
    const tile = attribute<'float'>('constructionTile', 'float').round()
    const bare = tile.equal(Tile.Water).or(tile.equal(faceTile(Block.Lava, 1)))
    terrain.colorNode = mix(vec3(terrain.colorNode!), frost, cover.mul(retention)).mul(shade)
    construction.colorNode = mix(vec3(construction.colorNode!), frost, cover).mul(shade)
    transition.colorNode = mix(vec3(transition.colorNode!), frost, bare.select(0, cover)).mul(shade)
    trees.colorNode = vec3(shade)
  }

  dispose() {
    this.probe.dispose()
    for (const image of Object.values(this.fallback)) image.dispose()
  }
}
