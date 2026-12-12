import { Data3DTexture, LinearFilter, Vector3 } from 'three'
import type { Material } from 'three'
import type { FireSource } from '../game/fire'
import { SIZE, chunkOf, columnKey, sameCell } from '../world/grid'
import type { ColumnVoxels } from '../world/column-voxels'
import { lightFieldSource, type LightFieldRequest, type LightFieldResult } from './light-field-request'
import type { Vec3 } from '../world/grid'
import type { World } from '../world/world'
import { TERRAIN_WIND_GAIN, TerrainLightField } from './terrain-light-field'
import { DAYLIGHT_DIMMING, LIGHT_CAPACITY } from './local-lights'
import { CarriedTorchLight, carriedTorchShader } from './carried-torch-light'

/**
 * Light field strength in the open relative to caves. Calibrated for dark rooms, the field would light the open far
 * weaker than the point lights it stands in for.
 */
const OUTDOOR_GAIN = 2.6

/** Chunk-aligned field origin that centers a field of `side` blocks on `value`. */
const originFor = (value: number, side: number) => (chunkOf(value) + .5) * SIZE - side / 2

export const terrainLightSampling = `
  uniform highp sampler3D terrainLightField;
  uniform vec3 terrainLightOrigin;
  uniform vec3 terrainLightSize;
  uniform bool terrainLightActive;
  uniform bool terrainLightOutdoors;
  uniform float terrainWindStrength;

  vec3 sampleTerrainLight(vec3 position) {
    vec3 texel = position - terrainLightOrigin;
    if (!terrainLightActive || any(lessThan(texel, vec3(0.5))) ||
        any(greaterThan(texel, terrainLightSize - 0.5))) return vec3(0.0);
    vec4 light = texture(terrainLightField, texel / terrainLightSize);
    return light.rgb * (1.0 + light.a * terrainWindStrength * ${TERRAIN_WIND_GAIN.toFixed(6)});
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
  private signature = ''
  private refresh = true
  private planned: Vec3 = [NaN, NaN, NaN]
  private worker?: Worker
  /** The previous texture's storage goes back to the worker while the displayed volume stays attached. */
  private spare?: Uint8Array<ArrayBuffer>
  private readonly sent = new Map<string, number>()
  private pending?: { id: number; origin: Vec3; signature: string }
  private requests = 0

  /** Resize the field to `width` × `height` × `width` blocks and choose whether it lights the open. */
  configure(width: number, height: number, outdoors: boolean) {
    this.uniforms.terrainLightOutdoors.value = outdoors
    if (this.field.width === width && this.field.height === height) return
    this.field = new TerrainLightField(width, height)
    this.spare = undefined
    this.pending = undefined
    this.uniforms.terrainLightActive.value = false
    this.texture.dispose()
    this.texture = this.uniforms.terrainLightField.value = this.fieldTexture()
    this.uniforms.terrainLightSize.value.set(width, height, width)
    this.signature = ''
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
      this.signature = ''
      this.sent.clear()
      this.pending = undefined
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
    const { width, height } = this.field
    const origin: Vec3 = [originFor(focus[0], width), originFor(focus[1], height), originFor(focus[2], width)]
    if (!this.refresh && sameCell(origin, this.planned)) return
    this.refresh = false
    this.planned = origin
    if (this.pending) {
      this.refresh = true
      return
    }
    const sources = this.sources.filter(({ cell: [x, y, z] }) => this.field.contains(x - origin[0], y - origin[1], z - origin[2]))
    const signature = this.signatureFor(world, origin, sources)
    if (signature === this.signature) return
    if (!sources.length) this.show(origin, false, signature)
    else if (this.worker) this.request(world, origin, sources, signature)
    else {
      this.field.rebuild(world.voxelAt, origin, sources)
      this.texture.needsUpdate = true
      this.show(origin, true, signature)
    }
  }

  /** Identify a field by its origin, the revisions of the columns it covers and its light sources. */
  private signatureFor(world: World, [ox, oy, oz]: Vec3, sources: readonly FireSource[]) {
    const revisions = []
    if (sources.length) {
      for (const [x, z] of this.coveredColumns(ox, oz)) {
        const column = world.columns.get(columnKey(x, z))
        revisions.push(column?.data ? column.revision : 0)
      }
    }
    const lights = sources.map(({ cell, kind }) => `${cell.join(',')}:${kind}`).sort()
    return `${ox},${oy},${oz}|${revisions.join(',')}|${lights.join(';')}`
  }

  private *coveredColumns(ox: number, oz: number) {
    const { width } = this.field
    for (let z = chunkOf(oz); z <= chunkOf(oz + width - 1); z++) {
      for (let x = chunkOf(ox); x <= chunkOf(ox + width - 1); x++) yield [x, z] as const
    }
  }

  /** Send the worker the columns that changed since its last build, then the build itself. */
  private request(world: World, origin: Vec3, sources: readonly FireSource[], signature: string) {
    const columns: [string, ColumnVoxels][] = []
    const keep: string[] = []
    const transfer: ArrayBuffer[] = []
    for (const [x, z] of this.coveredColumns(origin[0], origin[2])) {
      const key = columnKey(x, z)
      const column = world.columns.get(key)
      if (!column?.data) continue
      keep.push(key)
      if (this.sent.get(key) === column.revision) continue
      const snapshot = world.meshData(x, z)
      if (!snapshot) continue
      columns.push([key, snapshot])
      transfer.push(snapshot.data.buffer, ...Array.from(snapshot.sections.values(), section => section.buffer))
      if (snapshot.oceanFloor) transfer.push(snapshot.oceanFloor.buffer)
      this.sent.set(key, column.revision)
    }
    const kept = new Set(keep)
    for (const key of this.sent.keys()) if (!kept.has(key)) this.sent.delete(key)
    const id = ++this.requests
    this.pending = { id, origin, signature }
    const pixels = this.spare ?? new Uint8Array(this.field.pixels.length)
    this.spare = undefined
    transfer.push(pixels.buffer)
    const message: LightFieldRequest = {
      id, width: this.field.width, height: this.field.height, origin, bounds: [world.width, world.depth],
      sources: sources.map(lightFieldSource), columns, keep, pixels,
    }
    this.worker!.postMessage(message, transfer)
  }

  /** Show a finished background build unless the field was resized or replaced meanwhile. */
  private accept({ id, pixels }: LightFieldResult) {
    const pending = this.pending
    if (pending?.id !== id) return
    this.pending = undefined
    this.refresh = true
    if (pixels.length !== this.field.pixels.length) return
    this.spare = this.field.pixels
    this.texture.image.data = this.field.pixels = pixels
    this.texture.needsUpdate = true
    this.show(pending.origin, true, pending.signature)
  }

  private show(origin: Vec3, active: boolean, signature: string) {
    this.origin.set(...origin)
    this.uniforms.terrainLightActive.value = active
    this.signature = signature
  }

  private stopBackground() {
    this.worker?.terminate()
    this.worker = undefined
    this.spare = undefined
    this.pending = undefined
    this.sent.clear()
    this.refresh = true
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
        ${carriedTorchShader}
      ` + shader.fragmentShader
        .replace('#include <lights_pars_begin>', pointLightCover)
        .replace('vec3 geometryPosition = - vViewPosition;', `
          vec3 geometryPosition = - vViewPosition;
          vec3 terrainLight = vec3(0.0);
          float terrainLightBlend = 0.0;
          if (terrainLightActive && (voxelDaylight < 0.30 || terrainLightOutdoors)) {
            vec3 texel = terrainLightSample - terrainLightOrigin;
            vec3 edge = min(texel, terrainLightSize - texel);
            float inside = smoothstep(1.0, 5.0, min(edge.x, min(edge.y, edge.z)));
            terrainLightBlend = inside * (1.0 - smoothstep(0.025, 0.30, voxelDaylight));
            vec3 light = sampleTerrainLight(terrainLightSample);
            float fill = terrainLightBlend;
            // A dark sample cannot add outdoor light. Keep the cave blend for occluding direct lamps.
            if (terrainLightOutdoors && inside > 0.0 && any(greaterThan(light, vec3(0.0)))) {
              float open = inside * (1.0 - pointLightCover(geometryPosition)) * ${OUTDOOR_GAIN.toFixed(1)};
              fill = max(fill, open);
            }
            terrainLight = light * fill * 6.0;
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
