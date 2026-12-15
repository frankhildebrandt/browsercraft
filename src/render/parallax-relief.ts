import { ShaderChunk } from 'three'
import type { WebGLProgramParametersWithUniforms } from 'three'
import { tangentFrameGlsl, parallaxGlsl } from 'slop3.js/webgl/parallax'
import { ATLAS_SIZE, TILE_GUTTER, TILE_RESOLUTION } from '../world/tiles'
import { ShaderFeature, patchChunk } from 'slop3.js/three/shader-feature'

/** Relief depth as a share of one block face. Mortar joints and bark furrows sink this deep at most. */
const DEPTH = .045
/** Parallax never shifts further than the tile gutter can cover, in atlas texels. */
const MAX_SHIFT = TILE_GUTTER - 2

const tile = TILE_RESOLUTION / ATLAS_SIZE

/**
 * Relief mapping through the height packed into the normal atlas alpha (128 deepest, 255 surface), which costs no
 * extra texture unit. Everything after the march samples the shifted UV, while the
 * normal-map tangent frame keeps the smooth original UV.
 */
const reliefShader = /* glsl */ `
  vec2 rawBlockUv() { return vMapUv; }

  ${tangentFrameGlsl}
  ${parallaxGlsl}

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
          vec3 faceNormal = normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0);
          parallaxUv = s3Parallax(normalMap, rawBlockUv(), -vViewPosition, faceNormal,
            ${tile.toFixed(6)}, ${(DEPTH * tile).toFixed(6)}, ${(MAX_SHIFT / ATLAS_SIZE).toFixed(6)});`)
      .replace('#include <normal_fragment_begin>', tangentFrame)
  }
}
