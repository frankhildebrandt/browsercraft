import { flowEmissionGlsl } from 'slop3.js/webgl/emissive-tiles'
import type { Material } from 'three'
import { Block } from '../world/block-ids'
import { ATLAS_SIZE, ATLAS_TILES, TILE_GUTTER, TILE_RESOLUTION, TILE_STRIDE, geologyTile } from '../world/tiles'

const tile = geologyTile(Block.Lava)
const x = (tile % ATLAS_TILES * TILE_STRIDE + TILE_GUTTER) / ATLAS_SIZE
const y = 1 - (Math.floor(tile / ATLAS_TILES) * TILE_STRIDE + TILE_GUTTER + TILE_RESOLUTION) / ATLAS_SIZE
const size = TILE_RESOLUTION / ATLAS_SIZE
export const lavaAtlasBounds = [x, y, size] as const

/** Animate the glow inside the lava atlas tile without adding a render pass. */
export function animateLava(material: Material, clock: { value: number }, rift: { value: number }) {
  material.onBeforeCompile = shader => {
    shader.uniforms.lavaClock = clock
    shader.uniforms.riftLava = rift
    shader.fragmentShader = flowEmissionGlsl + 'uniform float lavaClock; uniform float riftLava;\n' + shader.fragmentShader.replace('#include <emissivemap_fragment>', `
      #include <emissivemap_fragment>
      #ifdef USE_EMISSIVEMAP
        totalEmissiveRadiance = s3FlowEmission(totalEmissiveRadiance, vEmissiveMapUv,
          vec3(${x}, ${y}, ${size}), lavaClock, riftLava);
      #endif
    `)
  }
}
