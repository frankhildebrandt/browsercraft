import type { Material } from 'three'
import type { UnderwaterView } from './underwater'

/** Weather haze belongs to the exposed side of terrain, including when viewed from a cave. */
export function applyTerrainFog(material: Material, water: UnderwaterView) {
  const previous = material.onBeforeCompile
  material.onBeforeCompile = (shader, renderer) => {
    previous.call(material, shader, renderer)
    shader.uniforms.terrainFogUnderwater = water.active
    shader.fragmentShader = 'uniform bool terrainFogUnderwater;\n' + shader.fragmentShader.replace('#include <fog_fragment>', `
      #ifdef USE_FOG
        float terrainFog = smoothstep(fogNear, fogFar, vFogDepth);
        float outdoors = smoothstep(0.0, 0.22, voxelDaylight);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, terrainFog * (terrainFogUnderwater ? 1.0 : outdoors));
      #endif
    `)
  }
}
