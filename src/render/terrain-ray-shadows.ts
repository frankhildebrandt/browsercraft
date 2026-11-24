import { ShaderChunk, Vector3 } from 'three'
import type { DataTexture, Material, Vector2 } from 'three'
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

  float rayTerrainHeight(vec2 offset) {
    vec2 uv = (offset / rayMapSpacing + 0.5) / rayMapSamples;
    return dot(texture2D(lodElevation, uv).rg, vec2(255.0, 65280.0)) + (${MIN_Y}.0);
  }

  bool rayInsideIsland(vec2 offset) {
    return all(greaterThanEqual(offset, vec2(0.0))) && all(lessThanEqual(offset, rayMapSize));
  }

  float terrainSunVisibility(vec3 point) {
    if (rayStrength <= 0.0 || point.y > rayPeak) return 1.0;
    vec2 origin = point.xz - rayMapOrigin;
    if (!rayInsideIsland(origin)) return 1.0;
    float height = rayTerrainHeight(origin);
    if (point.y < height - max(3.0, rayMapSpacing * 0.7)) return 1.0;
    float horizontal = length(raySun.xz);
    vec2 direction = raySun.xz / max(horizontal, 0.001);
    float slope = raySun.y / max(horizontal, 0.001);
    float base = max(point.y, height) + 0.7;
    float stepSize = max(4.0, rayMapSpacing);
    float travel = stepSize * 1.5;
    float shadow = 0.0;
    for (int stepIndex = 0; stepIndex < 36; stepIndex++) {
      vec2 offset = origin + direction * travel;
      float rayY = base + travel * slope;
      if (travel >= 680.0 || rayY > rayPeak || !rayInsideIsland(offset)) break;
      float cover = smoothstep(0.0, max(2.0, travel * 0.018), rayTerrainHeight(offset) - rayY);
      shadow = max(shadow, cover * (1.0 - smoothstep(490.0, 680.0, travel)));
      if (shadow >= 0.999) break;
      travel += max(stepSize, travel * 0.16);
    }
    return 1.0 - shadow * rayStrength;
  }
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
          ${kind === 'structure' ? 'uniform sampler2D lodElevation;' : ''}
          ${source}
        `)
        .replace('#include <lights_fragment_begin>', ShaderChunk.lights_fragment_begin)
        .replace(directional, `${directional}
          if (rayStrength > 0.0${kind === 'voxel' ? ' && voxelDaylight > 0.35' : ''}) {
            vec3 rayPoint = cameraPosition - transpose(mat3(viewMatrix)) * vViewPosition;
            directLight.color *= terrainSunVisibility(rayPoint);
          }
        `)
    }
  }
}
