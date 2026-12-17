import type { Material } from 'three'
import { aerialFogShader, makeFogUniforms } from './aerial-fog'
import { skyLight } from './environment'
import type { Atmosphere } from './environment'
import { volumetricGroundMistShader } from './ground-mist'
import type { GroundMist } from './ground-mist'
import type { UnderwaterView } from './underwater'
import { materialVolumeSun } from 'slop3.js/webgl/volume-fog'

/** A shared haze pass for the detailed world, low-poly terrain and distant structures. */
export class TerrainFog {
  readonly uniforms = makeFogUniforms()
  private readonly surface = { fogSurfaceAlpha: { value: false } }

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

  /**
   * Write the share of each opaque pixel that is surface rather than haze into alpha, so screen-space shading in the
   * post pipeline can darken the ground without darkening the fog in front of it.
   */
  separateSurface(enabled: boolean) {
    this.surface.fogSurfaceAlpha.value = enabled
  }

  apply(material: Material, voxel = false, localMist = false) {
    const previous = material.onBeforeCompile
    const programKey = material.customProgramCacheKey()
    material.customProgramCacheKey = () => `${programKey}|aerial-fog-${voxel ? 'voxel' : 'world'}-${localMist}`
    material.onBeforeCompile = (shader, renderer) => {
      previous.call(material, shader, renderer)
      Object.assign(shader.uniforms, this.atmosphere, this.uniforms, this.groundMist.uniforms, this.surface, {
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
          fogSurface *= 1.0 - opacity;
        }
      ` : ''
      shader.fragmentShader = varying + skyLight + aerialFogShader + volumetricGroundMistShader +
        'uniform vec3 terrainUnderwaterHaze;\nuniform bool fogSurfaceAlpha;\n' +
        shader.fragmentShader.replace('#include <shadowmap_pars_fragment>', `
          #include <shadowmap_pars_fragment>
          ${materialVolumeSun}
        `).replace('#include <tonemapping_fragment>', `
          vec3 fogOffset = transpose(mat3(viewMatrix)) * fogViewPosition;
          float fogSurface = 1.0;
          ${legacy}
          float fogOpacity = aerialFogOpacity(cameraPosition, fogOffset);
          if (!fogUnderwater && fogOpacity > 0.0) {
            vec3 fogRay = normalize(fogOffset);
            float haze = fogOpacity * ${outside};
            gl_FragColor.rgb = mix(gl_FragColor.rgb, fogSkyBackdrop(fogRay), haze);
            fogSurface *= 1.0 - haze;
          }
          if (!fogUnderwater && volumeFogSteps > 0) {
            vec4 volume = sampleVolumeFog(cameraPosition, fogOffset);
            gl_FragColor.rgb = gl_FragColor.rgb * volume.a + volume.rgb;
            fogSurface *= volume.a;
          }
          #ifdef OPAQUE
            if (fogSurfaceAlpha) gl_FragColor.a = fogSurface;
          #endif
          #include <tonemapping_fragment>
        `).replace('#include <fog_fragment>', `
          if (fogUnderwater) {
            gl_FragColor.rgb = mix(gl_FragColor.rgb, linearToOutputTexel(vec4(terrainUnderwaterHaze, 1.0)).rgb, fogOpacity);
          }
        `)
    }
  }
}
