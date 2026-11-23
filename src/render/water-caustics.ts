import type { Material } from 'three'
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
          float fade = underwaterTint * (1.0 - smoothstep(1.0, 15.0, waterLightDepth))
            * (1.0 - smoothstep(0.10, 0.32, footprint));
          if (fade > 0.0) {
            float t = waterLightClock * 0.64;
            float a = sin(dot(p, vec2(2.9, 1.7)) + t + sin(p.y * 1.57 - t));
            float b = sin(dot(p, vec2(-1.8, 3.4)) - t + sin(p.x * 1.31 + t * 0.63));
            float focus = 1.0 - smoothstep(0.025, 0.24, abs(a + b * 0.59));
            float receive = mix(0.28, 1.0, max(0.0, waterLightPosition.w));
            outgoingLight += vec3(0.10, 0.20, 0.21) * focus * receive * fade * waterLightStrength;
          }
        }
      }
      #include <opaque_fragment>
    `)
  }
}
