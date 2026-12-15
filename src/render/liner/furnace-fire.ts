import { flickerEmissionGlsl } from 'slop3.js/webgl/emissive-tiles'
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
    shader.fragmentShader = flickerEmissionGlsl + 'uniform float furnaceClock;\n' + shader.fragmentShader.replace('#include <emissivemap_fragment>', `
      #include <emissivemap_fragment>
      #ifdef USE_EMISSIVEMAP
        totalEmissiveRadiance *= s3FlickerEmission(vEmissiveMapUv, vec3(${left}, ${bottom}, ${right - left}), furnaceClock);
      #endif
    `)
  }
}
