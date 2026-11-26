import { Data3DTexture, LinearFilter, Vector3 } from 'three'
import type { Material } from 'three'
import type { FireSource } from '../game/fire'
import { SIZE, chunkOf, columnKey } from '../world/grid'
import type { Vec3 } from '../world/grid'
import type { World } from '../world/world'
import { TERRAIN_WIND_GAIN, TerrainLightField } from './terrain-light-field'
import { DAYLIGHT_DIMMING } from './local-lights'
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
 * How strongly the point lights already cover a view-space position: 1 well inside a light's reach, 0 outside all.
 * In the open, the light field only fills in where no point light reaches, so near lamps do not count twice.
 */
const pointLightCover = `
  #include <lights_pars_begin>
  uniform float terrainDaylight;

  /** Lamps under open sky fade against daylight like the point lights; caves and rooms keep them at full strength. */
  float openSkyLampDimming() {
    return 1.0 - ${DAYLIGHT_DIMMING.toFixed(2)} * terrainDaylight * smoothstep(0.30, 0.90, voxelDaylight);
  }

  float pointLightCover(vec3 position) {
    float cover = 0.0;
    #if NUM_POINT_LIGHTS > 0
      for (int i = 0; i < NUM_POINT_LIGHTS; i++) {
        float reach = pointLights[i].distance;
        if (reach > 0.0) cover = max(cover, 1.0 - smoothstep(0.5, 1.0, length(pointLights[i].position - position) / reach));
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
  }
  private world?: World
  private sources: readonly FireSource[] = []
  private signature = ''
  private refresh = true

  /** Resize the field to `width` × `height` × `width` blocks and choose whether it lights the open. */
  configure(width: number, height: number, outdoors: boolean) {
    this.uniforms.terrainLightOutdoors.value = outdoors
    if (this.field.width === width && this.field.height === height) return
    this.field = new TerrainLightField(width, height)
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

  setSources(world?: World, sources: readonly FireSource[] = []) {
    if (this.world !== world) this.signature = ''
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
    const [ox, oy, oz] = [originFor(focus[0], width), originFor(focus[1], height), originFor(focus[2], width)]
    if (!this.refresh && this.origin.x === ox && this.origin.y === oy && this.origin.z === oz) return
    this.refresh = false

    const sources = this.sources.filter(({ cell: [x, y, z] }) => this.field.contains(x - ox, y - oy, z - oz))
    this.uniforms.terrainLightActive.value = sources.length > 0
    const revisions = []
    if (sources.length) {
      for (let z = chunkOf(oz); z <= chunkOf(oz + width - 1); z++) {
        for (let x = chunkOf(ox); x <= chunkOf(ox + width - 1); x++) {
          const column = world.columns.get(columnKey(x, z))
          revisions.push(column?.data ? column.revision : 0)
        }
      }
    }
    const lights = sources.map(({ cell, kind }) => `${cell.join(',')}:${kind}`).sort()
    const signature = `${ox},${oy},${oz}|${revisions.join(',')}|${lights.join(';')}`
    if (signature === this.signature) return
    this.signature = signature
    this.origin.set(ox, oy, oz)
    this.field.rebuild(world.voxelAt, [ox, oy, oz], sources)
    this.texture.needsUpdate = true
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
            float open = inside * (1.0 - pointLightCover(geometryPosition)) * ${OUTDOOR_GAIN.toFixed(1)};
            float fill = terrainLightOutdoors ? max(terrainLightBlend, open) : terrainLightBlend;
            terrainLight = sampleTerrainLight(terrainLightSample) * fill * 6.0;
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
