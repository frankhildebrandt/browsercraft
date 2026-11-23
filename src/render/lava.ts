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
    shader.fragmentShader = 'uniform float lavaClock; uniform float riftLava;\n' + shader.fragmentShader.replace('#include <emissivemap_fragment>', `
      #include <emissivemap_fragment>
      #ifdef USE_EMISSIVEMAP
        vec2 lavaUv = (vEmissiveMapUv - vec2(${x}, ${y})) / ${size};
        if (all(greaterThanEqual(lavaUv, vec2(-0.001))) && all(lessThanEqual(lavaUv, vec2(1.001)))) {
          float heat = sin(lavaClock * 1.4 + lavaUv.x * 6.28318) * sin(lavaClock * 0.8 - lavaUv.y * 6.28318);
          totalEmissiveRadiance *= 1.22 + 0.28 * heat;
          totalEmissiveRadiance *= mix(vec3(1.0), vec3(1.02, 0.55, 0.26), riftLava);
        }
      #endif
    `)
  }
}
