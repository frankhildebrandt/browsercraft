import { aerialPerspectiveGlsl } from 'slop3.js/webgl/aerial-perspective'
import { Vector2 } from 'three'
import { WATERLINE } from '../world/ocean'

export function makeFogUniforms() {
  return {
    fogDistances: { value: new Vector2(43, 74) },
    lowlandMist: { value: 0 },
    lowlandDrift: { value: new Vector2() },
    aerialWeatherDetail: { value: 0 },
    precipitationHaze: { value: 0 },
    fogUnderwater: { value: false },
    viewerExposure: { value: 1 },
  }
}

export type AerialFogUniforms = ReturnType<typeof makeFogUniforms>

export const aerialFogShader = `
  uniform vec2 fogDistances;
  uniform float lowlandMist;
  uniform vec2 lowlandDrift;
  uniform float aerialWeatherDetail;
  uniform float precipitationHaze;
  uniform bool fogUnderwater;
  uniform float viewerExposure;

  float exteriorFog(float surfaceExposure) {
    return max(smoothstep(0.06, 0.72, viewerExposure), smoothstep(0.025, 0.38, surfaceExposure));
  }

  ${aerialPerspectiveGlsl}

  float aerialFogOpacity(vec3 eye, vec3 offset) {
    float travel = length(offset);
    float distanceHaze = smoothstep(fogDistances.x, fogDistances.y, travel);
    if (fogUnderwater || distanceHaze >= 1.0) return distanceHaze;
    return s3AerialFog(eye, offset, distanceHaze, lowlandDrift, aerialWeatherDetail, precipitationHaze,
      lowlandMist, ${WATERLINE}.0);
  }
`
