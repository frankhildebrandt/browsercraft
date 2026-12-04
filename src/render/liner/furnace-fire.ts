import type { Material } from 'three'
import { Block } from '../../world/block-ids'
import { faceTile } from '../../world/tiles'
import { atlasRect } from '../atlas-rect'

/** Let the coals behind the open doors of a lit boiler furnace breathe, inside its emissive atlas tile. */
export function animateFurnaceFire(material: Material, clock: { value: number }) {
  const [left, bottom, right] = atlasRect(faceTile(Block.LitBoilerFurnace, 0))
  const compile = material.onBeforeCompile
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer)
    shader.uniforms.furnaceClock = clock
    shader.fragmentShader = 'uniform float furnaceClock;\n' + shader.fragmentShader.replace('#include <emissivemap_fragment>', `
      #include <emissivemap_fragment>
      #ifdef USE_EMISSIVEMAP
        vec2 furnaceUv = (vEmissiveMapUv - vec2(${left}, ${bottom})) / ${right - left};
        if (all(greaterThanEqual(furnaceUv, vec2(-0.001))) && all(lessThanEqual(furnaceUv, vec2(1.001)))) {
          float draught = sin(furnaceClock * 5.3 + furnaceUv.x * 17.0) * sin(furnaceClock * 3.1 - furnaceUv.y * 11.0);
          float breath = sin(furnaceClock * 1.7 + floor(furnaceUv.x * 3.0) * 2.1);
          totalEmissiveRadiance *= 1.05 + .3 * draught + .22 * breath;
        }
      #endif
    `)
  }
}
