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

  float aerialFogOpacity(vec3 eye, vec3 offset) {
    float travel = length(offset);
    float distanceHaze = smoothstep(fogDistances.x, fogDistances.y, travel);
    if (fogUnderwater || distanceHaze >= 1.0) return distanceHaze;
    if (aerialWeatherDetail > 0.0 && precipitationHaze > 0.01) {
      float curtain = (1.0 - exp(-max(0.0, travel - 3.0) * .022 * precipitationHaze));
      float density = .85 + .15 * sin(offset.x * .076 + offset.z * .038 + lowlandDrift.x + lowlandDrift.y);
      distanceHaze += (1.0 - distanceHaze) * curtain * density * (.42 + aerialWeatherDetail * .11);
    }
    if (lowlandMist <= 0.01 || travel < 18.0) return distanceHaze;
    // A broad ground layer continues beyond the small, near-camera roof grid.
    vec3 bank = eye + offset * min(0.54, 96.0 / max(travel, 0.001));
    vec2 altitude = 1.0 - smoothstep(${WATERLINE + 10}.0, ${WATERLINE + 87}.0, vec2(bank.y, eye.y + offset.y));
    vec2 p = bank.xz * 0.022 - lowlandDrift;
    float bankShape = 0.72 + 0.28 * sin(p.x + 0.61 * sin(p.y)) * cos(p.y);
    float veil = lowlandMist * bankShape * max(altitude.x, altitude.y * 0.48) * smoothstep(18.0, 104.0, travel);
    if (aerialWeatherDetail > 0.0) {
      float bank2 = .5 + .5 * sin(p.x * 1.73 - p.y * .8 + .91 * sin(p.y * 1.6));
      float layer = exp(-max(0.0, bank.y - ${WATERLINE}.0) * .021);
      veil += (1.0 - veil) * lowlandMist * layer * bank2 * smoothstep(20.0, 130.0, travel) * (.22 + .095 * aerialWeatherDetail);
    }
    return distanceHaze + (1.0 - distanceHaze) * veil;
  }
`
