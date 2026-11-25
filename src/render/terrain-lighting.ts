import { Data3DTexture, LinearFilter, Vector3 } from 'three'
import type { Material } from 'three'
import type { FireSource } from '../game/fire'
import { SIZE, chunkOf, columnKey } from '../world/grid'
import type { Vec3 } from '../world/grid'
import type { World } from '../world/world'
import { LIGHT_FIELD_SIDE, TERRAIN_WIND_GAIN, TerrainLightField, withinLightField } from './terrain-light-field'
import { CarriedTorchLight, carriedTorchShader } from './carried-torch-light'

const SIDE = LIGHT_FIELD_SIDE
const originFor = (value: number) => (chunkOf(value) + .5) * SIZE - SIDE / 2

export const terrainLightSampling = `
  uniform highp sampler3D terrainLightField;
  uniform vec3 terrainLightOrigin;
  uniform bool terrainLightActive;
  uniform float terrainWindStrength;

  vec3 sampleTerrainLight(vec3 position) {
    vec3 texel = position - terrainLightOrigin;
    if (!terrainLightActive || any(lessThan(texel, vec3(0.5))) ||
        any(greaterThan(texel, vec3(${SIDE - .5})))) return vec3(0.0);
    vec4 light = texture(terrainLightField, texel / ${SIDE}.0);
    return light.rgb * (1.0 + light.a * terrainWindStrength * ${TERRAIN_WIND_GAIN.toFixed(6)});
  }
`

/** Keep a chunk-aligned light texture shared by both terrain quality modes. */
export class TerrainLighting {
  readonly carried = new CarriedTorchLight()
  private readonly field = new TerrainLightField()
  private readonly texture = new Data3DTexture(this.field.pixels, SIDE, SIDE, SIDE)
  private readonly origin = new Vector3()
  readonly uniforms = {
    terrainLightField: { value: this.texture },
    terrainLightOrigin: { value: this.origin },
    terrainLightActive: { value: false },
    terrainWindStrength: { value: 0 },
  }
  private world?: World
  private sources: readonly FireSource[] = []
  private signature = ''
  private refresh = true

  constructor() {
    this.texture.minFilter = this.texture.magFilter = LinearFilter
    this.texture.needsUpdate = true
  }

  setSources(world?: World, sources: readonly FireSource[] = []) {
    if (this.world !== world) this.signature = ''
    this.world = world
    this.sources = sources
    this.refresh = true
  }

  prepare(world: World | undefined, focus: Vec3, wind: number) {
    this.uniforms.terrainWindStrength.value = wind
    if (!world || world !== this.world) {
      this.uniforms.terrainLightActive.value = false
      return
    }
    const [ox, oy, oz] = focus.map(originFor) as Vec3
    if (!this.refresh && this.origin.x === ox && this.origin.y === oy && this.origin.z === oz) return
    this.refresh = false

    const sources = this.sources.filter(({ cell: [x, y, z] }) => withinLightField(x - ox, y - oy, z - oz))
    this.uniforms.terrainLightActive.value = sources.length > 0
    const revisions = []
    if (sources.length) {
      for (let z = chunkOf(oz); z <= chunkOf(oz + SIDE - 1); z++) {
        for (let x = chunkOf(ox); x <= chunkOf(ox + SIDE - 1); x++) {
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
        .replace('vec3 geometryPosition = - vViewPosition;', `
          vec3 geometryPosition = - vViewPosition;
          vec3 terrainLight = vec3(0.0);
          float terrainLightBlend = 0.0;
          if (terrainLightActive && voxelDaylight < 0.30) {
            vec3 texel = terrainLightSample - terrainLightOrigin;
            vec3 edge = min(texel, vec3(${SIDE}.0) - texel);
            float inside = smoothstep(1.0, 5.0, min(edge.x, min(edge.y, edge.z)));
            terrainLightBlend = inside * (1.0 - smoothstep(0.025, 0.30, voxelDaylight));
            terrainLight = sampleTerrainLight(terrainLightSample) * terrainLightBlend * 6.0;
          }
        `)
        .replace('getPointLightInfo( pointLight, geometryPosition, directLight );', `
          getPointLightInfo( pointLight, geometryPosition, directLight );
          directLight.color *= 1.0 - terrainLightBlend;
        `)
        .replace('getAmbientLightIrradiance( ambientLightColor ) * voxelDaylight;',
          'getAmbientLightIrradiance( ambientLightColor ) * voxelDaylight + terrainLight + sampleCarriedTorches(terrainLightSample);')
    }
  }
}
