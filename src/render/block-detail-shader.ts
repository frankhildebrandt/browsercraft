import { ShaderChunk, type DataTexture, type Material } from 'three'
import { microDetailGlsl, surfaceDetailGlsl } from 'slop3.js/webgl/surface-detail'
import { tangentNormalGlsl } from 'slop3.js/webgl/tangent-normal'
import { ATLAS_TILES, TILE_GUTTER, TILE_RESOLUTION } from '../world/atlas-layout'
import { HIRES_GRID, HIRES_PADDING } from './materials/hires-layout'
import { patchChunk } from 'slop3.js/three/shader-feature'

const sampling = /* glsl */ `
  uniform sampler2D blockDetail;
  uniform float blockDetailSize;

  ${microDetailGlsl}
  ${surfaceDetailGlsl({
    columns: ATLAS_TILES, tile: TILE_RESOLUTION, gutter: TILE_GUTTER, slots: HIRES_GRID, padding: HIRES_PADDING,
  })}
`

/** Reuse the detail lookup for color and, on PBR surfaces, tangent slopes and roughness. */
const surface = (pbr: boolean) => /* glsl */ `
  #include <map_fragment>
  ${pbr ? `
    vec2 microNormal = vec2(0.0);
    float microRoughness = 0.0;
    float microBlend = 0.0;
  ` : ''}
  #ifdef USE_MAP
    S3Detail grain = s3SurfaceDetail(blockDetail, vMapUv, blockDetailSize, ${pbr});
    diffuseColor.rgb *= grain.gain;
    ${pbr ? `
      microNormal = grain.slope;
      microRoughness = grain.roughness;
      microBlend = grain.blend;
    ` : ''}
  #endif
`

const packedNormal = patchChunk(ShaderChunk.normal_fragment_maps, [[
  'vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;',
  'vec3 mapN = s3TangentNormal(packedBlockSurface.rg, microNormal, microBlend);',
]])

/** Keep the detail sampler and its uniforms live across texture changes and asynchronous uploads. */
export function applyBlockDetail(material: Material, pbr: boolean, blockDetail: { value: DataTexture | null },
  blockDetailSize: { value: number }) {
  const compile = material.onBeforeCompile
  const key = material.customProgramCacheKey.bind(material)
  material.customProgramCacheKey = () => `${key()}|block-detail-${pbr ? 'pbr' : 'classic'}`
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer)
    Object.assign(shader.uniforms, { blockDetail, blockDetailSize })
    shader.fragmentShader = sampling + shader.fragmentShader.replace('#include <map_fragment>', surface(pbr))
    if (pbr) {
      shader.fragmentShader = tangentNormalGlsl + shader.fragmentShader
        .replace('#include <roughnessmap_fragment>', `vec3 packedBlockSurface = texture2D(normalMap, vNormalMapUv).rgb;
          float roughnessFactor = roughness * mix(packedBlockSurface.b, microRoughness, microBlend);`)
        .replace('#include <normal_fragment_maps>', packedNormal)
    }
  }
}
