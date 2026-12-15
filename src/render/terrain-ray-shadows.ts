import { ShaderChunk, Vector3 } from 'three'
import type { DataTexture, Material, Vector2 } from 'three'
import { heightfieldGlsl, terrainShadowsGlsl } from 'slop3.js/webgl/terrain-shadows'
import { MIN_Y } from '../world/grid'

interface HeightUniforms {
  lodElevation: { value: DataTexture | null }
  rayMapOrigin: { value: Vector2 }
  rayMapSize: { value: Vector2 }
  rayMapSamples: { value: Vector2 }
  rayMapSpacing: { value: number }
}

const source = /* glsl */ `
  uniform vec2 rayMapOrigin;
  uniform vec2 rayMapSize;
  uniform vec2 rayMapSamples;
  uniform float rayMapSpacing;
  uniform vec3 raySun;
  uniform float rayStrength;
  uniform float rayPeak;

  ${terrainShadowsGlsl}
`

/** Add heightfield visibility to the direct sun, leaving local lights and material emission intact. */
export class TerrainRayShadows {
  private readonly materials = new Set<Material>()
  private readonly raySun = { value: new Vector3(0, 1, 0) }
  private readonly rayStrength = { value: 0 }
  private readonly rayPeak = { value: 0 }
  private enabled = false

  constructor(private readonly terrain: HeightUniforms) {}

  setPeak(height: number) { this.rayPeak.value = height }

  configure(enabled: boolean) {
    if (this.enabled === enabled) return
    this.enabled = enabled
    if (!enabled) this.rayStrength.value = 0
    for (const material of this.materials) material.needsUpdate = true
  }

  update(direction: Vector3, strength: number) {
    if (!this.enabled) return
    this.raySun.value.copy(direction)
    this.rayStrength.value = this.terrain.lodElevation.value && direction.y > 0
      ? strength * Math.min(1, direction.y * 24) : 0
  }

  get heightMap() { return this.terrain }
  get peak() { return this.rayPeak.value }
  get strength() { return this.rayStrength.value }
  get active() { return this.rayStrength.value > 0 }

  apply(material: Material, kind: 'voxel' | 'terrain' | 'structure' = 'structure') {
    this.materials.add(material)
    const compile = material.onBeforeCompile
    const key = material.customProgramCacheKey()
    material.customProgramCacheKey = () => this.enabled ? `${key}|terrain-rays-${kind}` : key
    material.onBeforeCompile = (shader, renderer) => {
      compile.call(material, shader, renderer)
      Object.assign(shader.uniforms, this.terrain, { raySun: this.raySun, rayStrength: this.rayStrength, rayPeak: this.rayPeak })
      if (!this.enabled) return
      const directional = 'getDirectionalLightInfo( directionalLight, directLight );'
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
          ${kind === 'structure' ? `uniform sampler2D lodElevation;\n${heightfieldGlsl}` : ''}
          ${source}
        `)
        .replace('#include <lights_fragment_begin>', ShaderChunk.lights_fragment_begin)
        .replace(directional, `${directional}
          if (rayStrength > 0.0${kind === 'voxel' ? ' && voxelDaylight > 0.35' : ''}) {
            vec3 rayPoint = cameraPosition - transpose(mat3(viewMatrix)) * vViewPosition;
            rayPoint.xz -= rayMapOrigin;
            directLight.color *= s3TerrainSun(lodElevation, rayPoint, raySun, rayStrength,
              rayMapSamples, rayMapSize, rayMapSpacing, ${MIN_Y}.0, rayPeak);
          }
        `)
    }
  }
}
