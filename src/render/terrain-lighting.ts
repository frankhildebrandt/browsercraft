import { lightColumns } from 'slop3.js/lighting/columns'
import { FieldPlan } from 'slop3.js/lighting/field-plan'
import { Exchange } from 'slop3.js/render/exchange'
import { Residency } from 'slop3.js/render/residency'
import { lightSampleGlsl, lightVolumeGlsl } from 'slop3.js/webgl/light-volume'
import { Data3DTexture, LinearFilter, Vector3 } from 'three'
import type { Material } from 'three'
import type { FireSource } from '../game/fire'
import { SIZE, columnKey } from '../world/grid'
import { columnBuffers } from '../world/column-voxels'
import { lightFieldReader, lightFieldSource, type LightFieldRequest, type LightFieldResult, type LightFieldSource } from './light-field-request'
import type { Vec3 } from '../world/grid'
import type { Column, World } from '../world/world'
import { TERRAIN_WIND_GAIN, TerrainLightField } from './terrain-light-field'
import { DAYLIGHT_DIMMING, LIGHT_CAPACITY } from './local-lights'
import { CarriedTorchLight, carriedTorchShader } from './carried-torch-light'

/**
 * Light field strength in the open relative to caves. Calibrated for dark rooms, the field would light the open far
 * weaker than the point lights it stands in for.
 */
export const OUTDOOR_GAIN = 2.6

export const terrainLightSampling = `
  uniform highp sampler3D terrainLightField;
  uniform vec3 terrainLightOrigin;
  uniform vec3 terrainLightSize;
  uniform bool terrainLightActive;
  uniform bool terrainLightOutdoors;
  uniform float terrainWindStrength;

  ${lightSampleGlsl}
  vec3 sampleTerrainLight(vec3 position) {
    if (!terrainLightActive) return vec3(0.);
    return s3LightSample(terrainLightField, position - terrainLightOrigin, terrainLightSize,
      terrainWindStrength * ${TERRAIN_WIND_GAIN.toFixed(6)});
  }
`

/**
 * How strongly the point lights already cover a view-space position: 1 well inside a light's reach, 0 outside all,
 * scaled by each light's fade. In the open, the light field fills in where no point light reaches, so near lamps do
 * not count twice, and it takes over a lamp smoothly while that lamp fades out of the budget.
 */
const pointLightCover = `
  #include <lights_pars_begin>
  uniform float terrainDaylight;

  /** Lamps under open sky fade against daylight like the point lights; caves and rooms keep them at full strength. */
  float openSkyLampDimming() {
    return 1.0 - ${DAYLIGHT_DIMMING.toFixed(2)} * terrainDaylight * smoothstep(0.30, 0.90, voxelDaylight);
  }

  uniform vec4 terrainPointWeights[${LIGHT_CAPACITY / 4}];

  float pointLightCover(vec3 position) {
    float cover = 0.0;
    #if NUM_POINT_LIGHTS > 0
      for (int i = 0; i < NUM_POINT_LIGHTS; i++) {
        float reach = pointLights[i].distance;
        if (reach <= 0.0) continue;
        float near = 1.0 - smoothstep(0.5, 1.0, length(pointLights[i].position - position) / reach);
        cover = max(cover, near * terrainPointWeights[i / 4][i % 4]);
        if (cover >= 1.0) break;
      }
    #endif
    return cover;
  }
`

/**
 * Keep a chunk-aligned light texture shared by both terrain quality modes. In caves and rooms it replaces the point
 * lights; with `outdoors` it also lights the open wherever no point light reaches.
 */
export class TerrainLighting {
  readonly carried = new CarriedTorchLight()
  private field = new TerrainLightField()
  private texture = this.fieldTexture()
  private readonly origin = new Vector3()
  readonly uniforms = {
    terrainLightField: { value: this.texture },
    terrainLightOrigin: { value: this.origin },
    terrainLightSize: { value: new Vector3(this.field.width, this.field.height, this.field.width) },
    terrainLightActive: { value: false },
    terrainLightOutdoors: { value: false },
    terrainWindStrength: { value: 0 },
    terrainDaylight: { value: 0 },
    /** How far each point-light slot has faded in, four per vec4, so the light field takes over a fading lamp. */
    terrainPointWeights: { value: new Float32Array(LIGHT_CAPACITY) },
  }
  private world?: World
  private sources: readonly FireSource[] = []
  private plan = new FieldPlan(SIZE, this.field.width, this.field.height)
  private refresh = true
  private worker?: Worker
  private readonly exchange = new Exchange<Vec3>()
  private readonly sent = new Residency()

  /** Resize the field to `width` × `height` × `width` blocks and choose whether it lights the open. */
  configure(width: number, height: number, outdoors: boolean) {
    this.uniforms.terrainLightOutdoors.value = outdoors
    if (this.field.width === width && this.field.height === height) return
    this.field = new TerrainLightField(width, height)
    this.plan = new FieldPlan(SIZE, width, height)
    this.exchange.reset()
    this.uniforms.terrainLightActive.value = false
    this.texture.dispose()
    this.texture = this.uniforms.terrainLightField.value = this.fieldTexture()
    this.uniforms.terrainLightSize.value.set(width, height, width)
    this.refresh = true
  }

  private fieldTexture() {
    const { pixels, width, height } = this.field
    const texture = new Data3DTexture(pixels, width, height, width)
    texture.minFilter = texture.magFilter = LinearFilter
    texture.needsUpdate = true
    return texture
  }

  /**
   * Build the field in a worker from now on, so a rebuild never stalls a frame. The old field stays visible until the
   * new one arrives; without worker support the field keeps building on the main thread.
   */
  runInBackground() {
    if (this.worker || typeof Worker === 'undefined') return
    try {
      const worker = this.worker = new Worker(new URL('./light-field.worker.ts', import.meta.url), { type: 'module' })
      worker.onmessage = ({ data }: MessageEvent<LightFieldResult>) => this.accept(data)
      worker.onerror = () => this.stopBackground()
    } catch {
      this.stopBackground()
    }
  }

  setSources(world?: World, sources: readonly FireSource[] = []) {
    if (this.world !== world) {
      this.uniforms.terrainLightActive.value = false
      this.plan.reset()
      this.sent.clear()
      this.exchange.reset()
    }
    this.world = world
    this.sources = sources
    this.refresh = true
  }

  /** Follow the light sources around `focus`; `daylight` (0–1) dims lamps under open sky. */
  prepare(world: World | undefined, focus: Vec3, wind: number, daylight = 0) {
    this.uniforms.terrainWindStrength.value = wind
    this.uniforms.terrainDaylight.value = daylight
    if (!world || world !== this.world) {
      this.uniforms.terrainLightActive.value = false
      return
    }
    if (this.exchange.busy) return
    const origin = this.plan.follow(focus, this.refresh)
    if (!origin) return
    this.refresh = false
    const sources = this.sources.filter(({ cell: [x, y, z] }) => this.field.contains(x - origin[0], y - origin[1], z - origin[2]))
    const packed = sources.map(lightFieldSource)
    const columns = sources.length ? this.reachableColumns(world, origin, sources) : []
    if (!this.plan.changed(packed, columns)) return
    if (!packed.length) {
      this.show(origin, false)
      return
    }
    if (this.worker) {
      this.request(world, origin, packed, columns)
      return
    }
    const read = lightFieldReader(world.columns, origin, this.field.width, world.width, world.depth, this.field.height)
    this.field.rebuildPacked(read, origin, packed)
    this.texture.needsUpdate = true
    this.show(origin, true)
  }

  /** A lamp loses one level per step. More distant columns cannot affect the field or invalidate it on edits. */
  private reachableColumns(world: World, origin: Vec3, sources: readonly FireSource[]) {
    const columns: Column[] = []
    const field = { origin, width: this.field.width, size: SIZE }
    for (const [x, z] of lightColumns(sources, field, source => source.light.reach)) {
      const column = world.columns.get(columnKey(x, z))
      if (column?.data) columns.push(column)
    }
    return columns
  }

  /** Send the worker the columns that changed since its last build, then the build itself. */
  private request(world: World, origin: Vec3, sources: LightFieldSource[], covered: readonly Column[]) {
    const { keep, entries, buffers } = this.sent.prepare(covered, c => columnKey(c.x, c.z),
      c => world.meshData(c.x, c.z), columnBuffers)
    const { id, pixels } = this.exchange.begin(this.field.pixels, origin)
    const message: LightFieldRequest = {
      id, width: this.field.width, height: this.field.height, origin, bounds: [world.width, world.depth],
      sources, columns: entries, keep, pixels,
    }
    buffers.push(pixels.buffer)
    try {
      this.worker!.postMessage(message, buffers)
    } catch {
      this.stopBackground()
    }
  }

  /** Show a finished background build unless the field was resized or replaced meanwhile. */
  private accept({ id, pixels }: LightFieldResult) {
    const origin = this.exchange.finish(id, pixels, this.field.pixels)
    if (!origin) {
      if (!this.exchange.busy) this.plan.reset()
      return
    }
    this.texture.image.data = this.field.pixels = pixels
    this.texture.needsUpdate = true
    this.show(origin, true)
  }

  private show(origin: Vec3, active: boolean) {
    this.origin.set(...origin)
    this.uniforms.terrainLightActive.value = active
  }

  private stopBackground() {
    this.worker?.terminate()
    this.worker = undefined
    this.exchange.reset()
    this.sent.clear()
    this.plan.reset()
  }

  apply(material: Material) {
    const previous = material.onBeforeCompile
    material.onBeforeCompile = (shader, renderer) => {
      previous.call(material, shader, renderer)
      Object.assign(shader.uniforms, this.uniforms, this.carried.uniforms)
      const varying = 'varying vec3 terrainLightSample;\n'
      shader.vertexShader = varying + shader.vertexShader.replace('#include <project_vertex>', `
        #include <project_vertex>
        terrainLightSample = (modelMatrix * vec4(transformed + normalize(objectNormal) * 0.5, 1.0)).xyz;
      `)
      shader.fragmentShader = varying + `
        ${terrainLightSampling}
        ${lightVolumeGlsl}
        ${carriedTorchShader}
      ` + shader.fragmentShader
        .replace('#include <lights_pars_begin>', pointLightCover)
        .replace('vec3 geometryPosition = - vViewPosition;', `
          vec3 geometryPosition = - vViewPosition;
          vec3 terrainLight = vec3(0.0);
          float terrainLightBlend = 0.0;
          if (terrainLightActive && (voxelDaylight < 0.30 || terrainLightOutdoors)) {
            vec3 texel = terrainLightSample - terrainLightOrigin;
            vec2 weights = s3VolumeWeights(texel, terrainLightSize, voxelDaylight);
            terrainLightBlend = weights.y;
            vec3 light = sampleTerrainLight(terrainLightSample);
            float cover = 1.0;
            if (terrainLightOutdoors && weights.x > 0.0 && any(greaterThan(light, vec3(0.0)))) {
              cover = pointLightCover(geometryPosition);
            }
            terrainLight = s3VolumeLight(light, weights, cover, ${OUTDOOR_GAIN.toFixed(1)}, 6.0);
          }
          float lampDimming = openSkyLampDimming();
          terrainLight *= lampDimming;
        `)
        .replace('getPointLightInfo( pointLight, geometryPosition, directLight );', `
          getPointLightInfo( pointLight, geometryPosition, directLight );
          directLight.color *= 1.0 - terrainLightBlend;
        `)
        .replace('getAmbientLightIrradiance( ambientLightColor ) * voxelDaylight;',
          'getAmbientLightIrradiance( ambientLightColor ) * voxelDaylight + terrainLight + sampleCarriedTorches(terrainLightSample) * lampDimming;')
        .replace('#include <emissivemap_fragment>', `
          #include <emissivemap_fragment>
          totalEmissiveRadiance *= mix(1.0, openSkyLampDimming(), 0.55);
        `)
    }
  }
}
