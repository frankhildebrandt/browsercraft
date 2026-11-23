import type { Material } from 'three'
import { aerialFogShader, makeFogUniforms } from './aerial-fog'
import { skyLight } from './environment'
import type { Atmosphere } from './environment'
import type { UnderwaterView } from './underwater'

/** A shared haze pass for the detailed world, low-poly terrain and distant structures. */
export class TerrainFog {
  readonly uniforms = makeFogUniforms()

  constructor(private readonly atmosphere: Atmosphere, private readonly water: UnderwaterView) {}

  update(near: number, far: number, exterior: number, submerged: boolean, lowland: number, east: number, south: number) {
    const { fogDistances, lowlandMist, lowlandDrift, fogUnderwater, viewerExposure } = this.uniforms
    fogDistances.value.set(near, Math.max(near + 1, far))
    lowlandMist.value = lowland
    lowlandDrift.value.set((east * .022) % (Math.PI * 2), (south * .022) % (Math.PI * 2))
    fogUnderwater.value = submerged
    viewerExposure.value = exterior
  }

  apply(material: Material, voxel = false) {
    const previous = material.onBeforeCompile
    const programKey = material.customProgramCacheKey()
    material.customProgramCacheKey = () => `${programKey}|aerial-fog-${voxel ? 'voxel' : 'world'}`
    material.onBeforeCompile = (shader, renderer) => {
      previous.call(material, shader, renderer)
      Object.assign(shader.uniforms, this.atmosphere, this.uniforms, {
        terrainUnderwaterHaze: { value: this.water.haze },
      })
      const varying = 'varying vec3 fogViewPosition;\n'
      shader.vertexShader = varying + shader.vertexShader.replace('#include <project_vertex>', `
        #include <project_vertex>
        fogViewPosition = mvPosition.xyz;
      `)
      const outside = voxel
        ? 'exteriorFog(voxelDaylight)'
        : '1.0'
      shader.fragmentShader = varying + skyLight + aerialFogShader +
        'uniform vec3 terrainUnderwaterHaze;\n' +
        shader.fragmentShader.replace('#include <tonemapping_fragment>', `
          vec3 fogOffset = transpose(mat3(viewMatrix)) * fogViewPosition;
          float fogOpacity = aerialFogOpacity(cameraPosition, fogOffset);
          if (!fogUnderwater && fogOpacity > 0.0) {
            vec3 fogRay = normalize(fogOffset);
            gl_FragColor.rgb = mix(gl_FragColor.rgb, fogSkyBackdrop(fogRay), fogOpacity * ${outside});
          }
          #include <tonemapping_fragment>
        `).replace('#include <fog_fragment>', `
          if (fogUnderwater) {
            gl_FragColor.rgb = mix(gl_FragColor.rgb, linearToOutputTexel(vec4(terrainUnderwaterHaze, 1.0)).rgb, fogOpacity);
          }
        `)
    }
  }
}
