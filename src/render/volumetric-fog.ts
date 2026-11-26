import { Color, DepthTexture, LessEqualCompare, Matrix4, Vector3 } from 'three'
import type { DirectionalLight } from 'three'
import { HEIGHT } from '../world/grid'
import { OCEAN_SURFACE } from '../world/ocean'

const RANGE = 52
export const MAX_VOLUME_STEPS = 16

/** WebGL validates the comparison sampler even when the shader skips the shadow lookup. */
function emptyComparisonTexture() {
  const texture = new DepthTexture(1, 1)
  texture.compareFunction = LessEqualCompare
  texture.needsUpdate = true
  return texture
}

/** A bounded outdoor volume that uses the existing ground pattern and sunlight shadow map. */
export class VolumetricFog {
  private readonly emptyShadow = emptyComparisonTexture()
  readonly uniforms = {
    volumeFogSteps: { value: 0 },
    volumeFogExposure: { value: 0 },
    volumeSunStrength: { value: 0 },
    volumeSunColor: { value: new Color() },
    volumeLightDirection: { value: new Vector3(0, 1, 0) },
    volumeShadowMatrix: { value: new Matrix4() },
    volumeShadowMap: { value: this.emptyShadow },
    volumeHasShadow: { value: false },
  }

  update(steps: number, exposure: number) {
    this.uniforms.volumeFogSteps.value = Math.min(MAX_VOLUME_STEPS, steps)
    this.uniforms.volumeFogExposure.value = exposure
  }

  light(sun: DirectionalLight, direction: Vector3, strength: number) {
    this.uniforms.volumeSunStrength.value = strength
    this.uniforms.volumeSunColor.value.copy(sun.color)
    this.uniforms.volumeLightDirection.value.copy(direction)
    this.uniforms.volumeShadowMatrix.value = sun.shadow.matrix
    const map = sun.castShadow ? sun.shadow.map?.depthTexture : null
    this.uniforms.volumeShadowMap.value = map ?? this.emptyShadow
    this.uniforms.volumeHasShadow.value = Boolean(map)
  }
}

export const volumeFogShader = (grid: number, tilePeriod: number) => /* glsl */ `
  uniform int volumeFogSteps;
  uniform float volumeFogExposure;
  uniform float volumeSunStrength;
  uniform vec3 volumeSunColor;
  uniform vec3 volumeLightDirection;
  uniform mat4 volumeShadowMatrix;

  float volumeSunVisibility(vec3 point);

  float volumeShadowEdge(vec3 point) {
    vec3 edge = min(point, 1.0 - point);
    return smoothstep(0.0, .075, min(edge.x, min(edge.y, edge.z)));
  }

  vec3 volumeShadowPosition(vec3 point) {
    return (volumeShadowMatrix * vec4(point, 1.0)).xyz - vec3(0.0, 0.0, .00045);
  }

  float volumeDensity(vec3 point) {
    vec2 uv = (point.xz - groundMistOrigin) / ${grid}.0;
    vec2 edge = min(uv, 1.0 - uv);
    float local = smoothstep(0.0, .17, min(edge.x, edge.y));
    const float seaLevel = ${OCEAN_SURFACE.toFixed(3)};
    float floorY = local > 0.0 ? texture2D(groundMistFloor, uv).r : seaLevel;
    float fromGround = point.y - floorY;
    float fromSea = point.y - seaLevel;
    float low = smoothstep(-.15, .40, fromGround) * (1.0 - smoothstep(.55, 2.8, fromGround));
    float bank = smoothstep(-.10, .45, fromSea) * (1.0 - smoothstep(3.0, 9.5, fromSea)) * .36;
    float layer = mix(bank, low, local);
    if (layer <= .001 || (local > .70 && floorY >= ${HEIGHT}.0)) return 0.0;

    // Slice the same tile along two different planes to build a continuous 3D density.
    vec2 drift = point.xz - groundMistDrift;
    vec2 billows = (drift + vec2(point.y * 1.7, -point.y * .94)) / ${tilePeriod}.0;
    float body = texture2D(groundMistPattern, billows).r;
    float detail = texture2D(groundMistPattern, billows.yx * 2.0 + vec2(.28, .58) + point.y * vec2(.012, -.007)).r;
    float cloud = smoothstep(.32, .71, body * .79 + detail * .21);
    return layer * cloud;
  }

  // Integrate extinction and single scattering up to the visible surface.
  vec4 sampleVolumeFog(vec3 eye, vec3 offset) {
    float strength = groundMistAmount * smoothstep(.015, .48, volumeFogExposure);
    float distanceToSurface = length(offset);
    if (volumeFogSteps == 0 || strength <= .006 || distanceToSurface <= .02) return vec4(0.0, 0.0, 0.0, 1.0);
    vec3 ray = offset / distanceToSurface;
    float travel = min(distanceToSurface, ${RANGE}.0);
    float facing = max(dot(ray, volumeLightDirection), 0.0);
    float sunlight = volumeSunStrength * (.13 + 1.26 * pow(facing, 5.0));
    vec3 ambient = groundMistColor * (.58 + .22 * daylight);
    int steps = min(volumeFogSteps, max(4, int(ceil(travel / 1.35))));
    float stepSize = travel / float(steps);
    float phase = .12 + .76 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
    float transmittance = 1.0;
    vec3 scattered = vec3(0.0);
    for (int i = 0; i < ${MAX_VOLUME_STEPS}; i++) {
      if (i >= steps || transmittance < .025) break;
      vec3 point = eye + ray * ((float(i) + phase) * stepSize);
      float density = volumeDensity(point);
      if (density < .002) continue;
      float opacity = 1.0 - exp(-strength * density * stepSize * .18);
      float visibility = sunlight > .008 ? volumeSunVisibility(point) : 1.0;
      vec3 skylight = ambient * mix(.42, 1.0, visibility);
      scattered += transmittance * opacity * (skylight + volumeSunColor * visibility * sunlight);
      transmittance *= 1.0 - opacity;
    }
    return vec4(scattered, transmittance);
  }

  vec3 compositeVolumeFog(vec3 color, vec3 eye, vec3 offset) {
    vec4 fog = sampleVolumeFog(eye, offset);
    return color * fog.a + fog.rgb;
  }
`

export const standaloneVolumeSun = /* glsl */ `
  uniform highp sampler2DShadow volumeShadowMap;
  uniform bool volumeHasShadow;

  float volumeSunVisibility(vec3 point) {
    if (!volumeHasShadow) return 1.0;
    vec3 uv = volumeShadowPosition(point);
    float edge = volumeShadowEdge(uv);
    return edge > 0.0 ? mix(1.0, texture(volumeShadowMap, uv), edge) : 1.0;
  }
`

export const materialVolumeSun = /* glsl */ `
  #if defined(USE_SHADOWMAP) && defined(SHADOWMAP_TYPE_PCF) && NUM_DIR_LIGHT_SHADOWS > 0
    float volumeSunVisibility(vec3 point) {
      vec3 uv = volumeShadowPosition(point);
      float edge = volumeShadowEdge(uv);
      return edge > 0.0 ? mix(1.0, texture(directionalShadowMap[0], uv), edge) : 1.0;
    }
  #else
    ${standaloneVolumeSun}
  #endif
`
