import type { Material } from 'three'
import { aerialFogShader, makeFogUniforms } from './aerial-fog'
import { skyLight } from './environment'
import type { Atmosphere } from './environment'
import { volumetricGroundMistShader } from './ground-mist'
import type { GroundMist } from './ground-mist'
import type { UnderwaterView } from './underwater'
import { materialVolumeSun } from './volumetric-fog'

/** A shared haze pass for the detailed world, low-poly terrain and distant structures. */
export class TerrainFog {
  readonly uniforms = makeFogUniforms()

  constructor(private readonly atmosphere: Atmosphere, private readonly water: UnderwaterView,
    private readonly groundMist: GroundMist) {}

  weather(detail: number, precipitation: number) {
    this.uniforms.aerialWeatherDetail.value = detail
    this.uniforms.precipitationHaze.value = precipitation
  }

  update(near: number, far: number, exterior: number, submerged: boolean, lowland: number, east: number, south: number) {
    const { fogDistances, lowlandMist, lowlandDrift, fogUnderwater, viewerExposure } = this.uniforms
    fogDistances.value.set(near, Math.max(near + 1, far))
    lowlandMist.value = lowland
    lowlandDrift.value.set((east * .022) % (Math.PI * 2), (south * .022) % (Math.PI * 2))
    fogUnderwater.value = submerged
    viewerExposure.value = exterior
  }

  apply(material: Material, voxel = false, localMist = false) {
    const previous = material.onBeforeCompile
    const programKey = material.customProgramCacheKey()
    material.customProgramCacheKey = () => `${programKey}|aerial-fog-${voxel ? 'voxel' : 'world'}-${localMist}`
    material.onBeforeCompile = (shader, renderer) => {
      previous.call(material, shader, renderer)
      Object.assign(shader.uniforms, this.atmosphere, this.uniforms, this.groundMist.uniforms, {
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
      const legacy = localMist ? `
        if (volumeFogSteps == 0) {
          float opacity = groundMistOpacity(cameraPosition, cameraPosition + fogOffset);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, groundMistColor, opacity);
        }
      ` : ''
      shader.fragmentShader = varying + skyLight + aerialFogShader + volumetricGroundMistShader +
        'uniform vec3 terrainUnderwaterHaze;\n' +
        shader.fragmentShader.replace('#include <shadowmap_pars_fragment>', `
          #include <shadowmap_pars_fragment>
          ${materialVolumeSun}
        `).replace('#include <tonemapping_fragment>', `
          vec3 fogOffset = transpose(mat3(viewMatrix)) * fogViewPosition;
          ${legacy}
          float fogOpacity = aerialFogOpacity(cameraPosition, fogOffset);
          if (!fogUnderwater && fogOpacity > 0.0) {
            vec3 fogRay = normalize(fogOffset);
            gl_FragColor.rgb = mix(gl_FragColor.rgb, fogSkyBackdrop(fogRay), fogOpacity * ${outside});
          }
          if (!fogUnderwater && volumeFogSteps > 0) {
            gl_FragColor.rgb = compositeVolumeFog(gl_FragColor.rgb, cameraPosition, fogOffset);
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
