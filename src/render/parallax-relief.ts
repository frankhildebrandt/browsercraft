import { ShaderChunk } from 'three'
import type { WebGLProgramParametersWithUniforms } from 'three'
import { ATLAS_SIZE, TILE_GUTTER, TILE_RESOLUTION } from '../world/tiles'
import { ShaderFeature, patchChunk } from './shader-feature'

/** Relief depth as a share of one block face. Mortar joints and bark furrows sink this deep at most. */
const DEPTH = .045
/** Parallax never shifts further than the tile gutter can cover, in atlas texels. */
const MAX_SHIFT = TILE_GUTTER - 2
const MAX_LAYERS = 32

const tile = TILE_RESOLUTION / ATLAS_SIZE

/**
 * Relief mapping through the height packed into the normal atlas alpha (128 deepest, 255 surface), which costs no
 * extra texture unit. Everything after the march samples the shifted UV, while the
 * normal-map tangent frame keeps the smooth original UV.
 */
const reliefShader = /* glsl */ `
  vec2 rawBlockUv() { return vMapUv; }

  float reliefDepth(vec2 uv, vec2 dx, vec2 dy) { return clamp((1.0 - textureGrad(normalMap, uv, dx, dy).a) * 2.008, 0.0, 1.0); }

  /** March the view ray down into the height field of this face and return where it meets the surface. */
  vec2 reliefUv(vec2 uv, vec3 position, vec3 normal) {
    vec2 dx = dFdx(uv), dy = dFdy(uv);
    vec3 q0 = dFdx(position), q1 = dFdy(position);
    vec3 q1perp = cross(q1, normal), q0perp = cross(normal, q0);
    vec3 tangent = q1perp * dx.x + q0perp * dy.x;
    vec3 bitangent = q1perp * dx.y + q0perp * dy.y;
    float frame = max(dot(tangent, tangent), dot(bitangent, bitangent));
    float texels = max(length(dx), length(dy)) / ${tile.toFixed(6)};
    float weight = 1.0 - smoothstep(1.0 / 96.0, 1.0 / 40.0, texels);
    if (frame <= 0.0 || weight <= 0.0) return uv;
    frame = inversesqrt(frame);
    vec3 eye = normalize(-position);
    vec3 view = vec3(dot(eye, tangent * frame), dot(eye, bitangent * frame), dot(eye, normal));
    if (view.z <= 0.05) return uv;
    vec2 shift = view.xy / max(view.z, 0.25) * ${(DEPTH * tile).toFixed(6)} * weight;
    float limit = ${(MAX_SHIFT / ATLAS_SIZE).toFixed(6)};
    shift *= min(1.0, limit / max(length(shift), 1e-6));
    float layers = mix(${MAX_LAYERS}.0, 8.0, view.z);
    vec2 stride = shift / layers;
    float layer = 1.0 / layers;
    float rayDepth = 0.0;
    vec2 point = uv;
    float surface = reliefDepth(point, dx, dy);
    for (int i = 0; i < ${MAX_LAYERS}; i++) {
      if (rayDepth >= surface) break;
      point -= stride;
      rayDepth += layer;
      surface = reliefDepth(point, dx, dy);
    }
    vec2 previous = point + stride;
    float after = surface - rayDepth;
    float before = reliefDepth(previous, dx, dy) - rayDepth + layer;
    return mix(point, previous, clamp(after / (after - before), 0.0, 1.0));
  }

  vec2 parallaxUv;
  #define vMapUv parallaxUv
  #define vNormalMapUv parallaxUv
  #define vEmissiveMapUv parallaxUv
`

const tangentFrame = patchChunk(ShaderChunk.normal_fragment_begin, [['vNormalMapUv', 'rawBlockUv()']])

/** Parallax relief for the detailed voxel material: stones, joints and bark gain real depth at grazing angles. */
export class ParallaxRelief extends ShaderFeature {
  constructor() { super('parallax-relief') }

  protected patch(shader: WebGLProgramParametersWithUniforms) {
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `${reliefShader}
        void main() {
          parallaxUv = reliefUv(rawBlockUv(), -vViewPosition, normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0));`)
      .replace('#include <normal_fragment_begin>', tangentFrame)
  }
}
