import { Vector2 } from 'three'
import { WATERLINE } from '../world/ocean'

export function makeFogUniforms() {
  return {
    fogDistances: { value: new Vector2(43, 74) },
    lowlandMist: { value: 0 },
    lowlandDrift: { value: new Vector2() },
    fogUnderwater: { value: false },
    viewerExposure: { value: 1 },
  }
}

export type AerialFogUniforms = ReturnType<typeof makeFogUniforms>

export const aerialFogShader = `
  uniform vec2 fogDistances;
  uniform float lowlandMist;
  uniform vec2 lowlandDrift;
  uniform bool fogUnderwater;
  uniform float viewerExposure;

  float exteriorFog(float surfaceExposure) {
    return max(smoothstep(0.06, 0.72, viewerExposure), smoothstep(0.025, 0.38, surfaceExposure));
  }

  float aerialFogOpacity(vec3 eye, vec3 offset) {
    float travel = length(offset);
    float distanceHaze = smoothstep(fogDistances.x, fogDistances.y, travel);
    if (fogUnderwater || lowlandMist <= 0.01 || travel < 18.0 || distanceHaze >= 1.0) return distanceHaze;
    // A broad ground layer continues beyond the small, near-camera roof grid.
    vec3 bank = eye + offset * min(0.54, 96.0 / max(travel, 0.001));
    vec2 altitude = 1.0 - smoothstep(${WATERLINE + 10}.0, ${WATERLINE + 87}.0, vec2(bank.y, eye.y + offset.y));
    vec2 p = bank.xz * 0.022 - lowlandDrift;
    float bankShape = 0.72 + 0.28 * sin(p.x + 0.61 * sin(p.y)) * cos(p.y);
    float veil = lowlandMist * bankShape * max(altitude.x, altitude.y * 0.48) * smoothstep(18.0, 104.0, travel);
    return distanceHaze + (1.0 - distanceHaze) * veil;
  }
`
