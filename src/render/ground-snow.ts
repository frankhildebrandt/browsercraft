import type { Material } from 'three'
import { Block } from '../world/block-ids'
import { OCEAN_SURFACE } from '../world/ocean'
import { faceTile, Tile } from '../world/tiles'
import { lavaAtlasBounds } from './lava'
import { PRECIPITATION_GRID } from './precipitation'
import type { Precipitation } from './precipitation'
import { precipitationRoofShader } from './precipitation-roof'

const [lavaX, lavaY, lavaSize] = lavaAtlasBounds
type SnowSurface = 'voxel' | 'overview' | 'transition' | 'construction'

export const snowRoofShader = /* glsl */ `
  ${precipitationRoofShader}

  float snowExposure(vec3 position, float fallback) {
    vec2 uv = (floor(position.xz) - rainOrigin + 0.5) / ${PRECIPITATION_GRID}.0;
    vec2 offset = abs(uv - 0.5);
    float region = 1.0 - smoothstep(0.39, 0.49, max(offset.x, offset.y));
    if (region <= 0.0) return fallback;
    float aboveRoof = position.y - texture2D(rainCeiling, uv).r;
    return mix(fallback, smoothstep(-0.16, -0.02, aboveRoof), region);
  }
`

const powder = /* glsl */ `
  uniform float groundSnowCover;
  uniform float groundSnowDetail;
  varying vec3 snowPosition;
  varying vec3 snowNormal;

  float powderHash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 31.32);
    return fract((q.x + q.y) * q.z);
  }

  float powderNoise(vec2 p) {
    vec2 cell = floor(p);
    vec2 t = fract(p);
    t = t * t * (3.0 - 2.0 * t);
    return mix(mix(powderHash(cell), powderHash(cell + vec2(1, 0)), t.x),
      mix(powderHash(cell + vec2(0, 1)), powderHash(cell + 1.0), t.x), t.y);
  }
`

/** Coat exposed upward surfaces with snow without remeshing or changing collision. */
export class GroundSnow {
  readonly cover = { value: 0 }
  readonly detail = { value: 0 }
  readonly exposure

  constructor(roof: Precipitation['ground']) {
    this.exposure = { rainCeiling: roof.rainCeiling, rainOrigin: roof.rainOrigin }
  }

  apply(material: Material, surface: SnowSurface) {
    const previous = material.onBeforeCompile
    const voxel = surface === 'voxel'
    const overview = surface === 'overview'
    material.onBeforeCompile = (shader, renderer) => {
      previous.call(material, shader, renderer)
      shader.uniforms.groundSnowCover = this.cover
      shader.uniforms.groundSnowDetail = this.detail
      if (voxel) Object.assign(shader.uniforms, this.exposure)
      shader.vertexShader = `
        varying vec3 snowPosition;
        varying vec3 snowNormal;
        ${overview ? 'attribute float snowRetention; varying float snowMaterial;' : ''}
      ` + shader.vertexShader.replace('#include <project_vertex>', `
        #include <project_vertex>
        snowPosition = (modelMatrix * vec4(transformed, 1.0)).xyz;
        snowNormal = normalize(mat3(modelMatrix) * objectNormal);
        ${overview ? 'snowMaterial = snowRetention;' : ''}
      `)
      shader.fragmentShader = powder + (voxel ? snowRoofShader : '') +
        (overview ? 'varying float snowMaterial;\n' : '') + shader.fragmentShader.replace('#include <alphatest_fragment>', `
        #include <alphatest_fragment>
        float settledSnow = 0.0;
        if (groundSnowCover > 0.015 && snowPosition.y > ${OCEAN_SURFACE.toFixed(3)}) {
          float upward = snowNormal.y;
          float slope = smoothstep(0.42, 0.90, upward);
          ${voxel ? `
            vec2 lava = (vMapUv - vec2(${lavaX}, ${lavaY})) / ${lavaSize};
            bool hot = all(greaterThanEqual(lava, vec2(0.0))) && all(lessThanEqual(lava, vec2(1.0)));
            vec3 insideFace = snowPosition - snowNormal * 0.002;
            float openSky = snowExposure(vec3(insideFace.x, snowPosition.y, insideFace.z), smoothstep(0.95, 0.998, voxelDaylight));
            float rim = 0.32 * (1.0 - abs(upward)) * smoothstep(0.86, 0.99, fract(snowPosition.y - 0.002));
            slope = hot ? 0.0 : (slope + rim) * openSky;
          ` : overview ? 'slope *= smoothstep(0.45, 0.9, snowMaterial);' : surface === 'transition' ? `
            float tile = floor(distantBlockMaterial.x + 0.5);
            if (tile == ${Tile.Water}.0 || tile == ${faceTile(Block.Lava, 1)}.0) slope = 0.0;
          ` : ''}
          if (slope > 0.0) {
            float drift = 0.68 * powderNoise(snowPosition.xz * 0.24) + 0.32 * powderNoise(snowPosition.xz * 1.25);
            if (groundSnowDetail > 0.0) drift += (powderNoise(snowPosition.xz * vec2(.36, 2.1)) - .5) * .29;
            float threshold = 0.31 + drift * 0.39;
            float settled = smoothstep(threshold - 0.19, threshold + 0.16, groundSnowCover);
            settledSnow = (settled * 0.93 + groundSnowCover * 0.07) * slope;
            float footprint = max(length(dFdx(snowPosition.xz)), length(dFdy(snowPosition.xz)));
            float grain = (powderNoise(snowPosition.xz * 18.0) - 0.5) * (1.0 - smoothstep(0.02, 0.14, footprint));
            if (groundSnowDetail > 0.0 && footprint < .048) {
              grain += (powderNoise(snowPosition.xz * 63.0) - .5) * (1.0 - smoothstep(.008, .048, footprint)) * .82;
            }
            vec3 frost = vec3(0.76, 0.84, 0.9) * (0.91 + groundSnowCover * 0.12 + grain * 0.14);
            diffuseColor.rgb = mix(diffuseColor.rgb, frost, settledSnow);
          }
        }
      `).replace('#include <roughnessmap_fragment>', `
        #include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.96, settledSnow);
      `).replace('#include <normal_fragment_maps>', `
        #include <normal_fragment_maps>
        normal = normalize(mix(normal, nonPerturbedNormal, settledSnow * 0.8));
      `)
    }
  }
}
