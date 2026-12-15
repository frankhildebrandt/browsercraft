import type { Material } from 'three'
import { causticsGlsl } from 'slop3.js/webgl/caustics'
import type { makeAtmosphere } from './environment'
import type { UnderwaterView } from './underwater'

const position = 'varying vec4 waterLightPosition;\n'

/** Add the moving light focused by shallow ripples to submerged terrain. */
export function applyWaterLighting(material: Material, water: UnderwaterView, air: ReturnType<typeof makeAtmosphere>) {
  const compile = material.onBeforeCompile
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer)
    shader.uniforms.isUnderwater = water.active
    shader.uniforms.waterLightSurface = water.surface
    shader.uniforms.waterLightStrength = water.sunlight
    shader.uniforms.waterLightClock = air.clock
    shader.uniforms.waterLightSun = air.sunDirection
    shader.vertexShader = position + shader.vertexShader.replace('#include <project_vertex>', `
      #include <project_vertex>
      waterLightPosition = vec4((modelMatrix * vec4(transformed, 1.0)).xyz, objectNormal.y);
    `)
    shader.fragmentShader = position + `
      ${causticsGlsl}
      uniform bool isUnderwater;
      uniform float waterLightSurface;
      uniform float waterLightStrength;
      uniform float waterLightClock;
      uniform vec3 waterLightSun;
    ` + shader.fragmentShader.replace('#include <opaque_fragment>', `
      if (isUnderwater) {
        float waterLightDepth = waterLightSurface - waterLightPosition.y;
        float underwaterTint = smoothstep(0.0, 0.25, waterLightDepth);
        outgoingLight *= mix(vec3(1.0), vec3(0.65, 0.92, 0.99), underwaterTint);
        if (waterLightStrength > 0.01) {
          vec2 p = waterLightPosition.xz + waterLightSun.xz * waterLightDepth * 0.65;
          float footprint = max(length(dFdx(p)), length(dFdy(p)));
          float fade = s3CausticFade(underwaterTint, waterLightDepth, footprint);
          if (fade > 0.0) outgoingLight += s3CausticLight(p, waterLightClock, waterLightPosition.w, fade, waterLightStrength);
        }
      }
      #include <opaque_fragment>
    `)
  }
}
