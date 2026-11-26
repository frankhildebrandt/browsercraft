import type { Material } from 'three'
import type { makeAtmosphere } from './environment'
import { lavaAtlasBounds } from './lava'
import { PRECIPITATION_GRID } from './precipitation'
import type { Precipitation } from './precipitation'
import { precipitationRoofShader } from './precipitation-roof'

const [lavaX, lavaY, lavaSize] = lavaAtlasBounds

const varyings = `
  varying vec3 rainPosition;
  varying vec3 rainNormal;
`

const ground = `
  ${precipitationRoofShader}
  uniform float groundWetness;
  uniform float groundRainfall;
  uniform float groundRainClock;
  uniform float groundRainDaylight;
  uniform vec3 groundRainSky;
  uniform float groundRainDetail;
  uniform float groundRainAnimation;

  float groundRainHash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }

  float groundRainNoise(vec2 p) {
    vec2 cell = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(groundRainHash(cell), groundRainHash(cell + vec2(1, 0)), f.x),
      mix(groundRainHash(cell + vec2(0, 1)), groundRainHash(cell + 1.0), f.x), f.y);
  }

  float groundRainImpact(vec2 p, float footprint) {
    vec2 grid = p * 1.55;
    vec2 cell = floor(grid);
    float age = fract(groundRainClock * 1.7 + groundRainHash(cell + 37.4));
    vec2 offset = vec2(groundRainHash(cell + 11.7), groundRainHash(cell - 23.5));
    float distanceToDrop = length(fract(grid) - mix(vec2(0.29), vec2(0.71), offset));
    float radius = age * 0.39 + 0.026;
    float ring = 1.0 - smoothstep(0.012, 0.026 + footprint * 0.62, abs(distanceToDrop - radius));
    float splash = (1.0 - smoothstep(0.027, 0.073 + footprint * 0.5, distanceToDrop)) *
      (1.0 - smoothstep(0.05, 0.25, age));
    float count = step(groundRainHash(cell + 51.8), 0.22 + groundRainfall * 0.74);
    return (ring * (1.0 - smoothstep(0.10, 0.70, age)) + splash * 1.25) * count *
      (1.0 - smoothstep(0.044, 0.20, footprint));
  }

  float wetFilmDrops(vec2 p, float footprint, float scale) {
    vec2 grid = p * scale;
    vec2 cell = floor(grid);
    float seed = groundRainHash(cell + 41.8 + scale);
    float tick = groundRainAnimation * (1.0 + seed * 1.7) + seed * 18.4;
    float eventSeed = groundRainHash(cell + floor(tick) * 4.1);
    float age = fract(tick);
    vec2 center = .25 + .50 * vec2(eventSeed, groundRainHash(cell + floor(tick) * 3.6));
    float distanceToDrop = length(fract(grid) - center);
    float radius = age * mix(.20, .47, seed) + .018;
    float ring = 1.0 - smoothstep(.007, .032 + footprint * scale * .66, abs(distanceToDrop - radius));
    float splash = (1.0 - smoothstep(.022, .075, distanceToDrop)) * (1.0 - smoothstep(.02, .16, age));
    float contrast = .62 * ring + splash;
    return contrast * exp(-age * 2.4) * step(eventSeed, groundRainfall) * (1.0 - smoothstep(.04, .3, footprint * scale));
  }
`

const coverage = `
  float damp = 0.0;
  float pools = 0.0;
  float impacts = 0.0;
  #ifdef USE_MAP
    if (groundWetness > 0.015) {
      float footprint = max(length(dFdx(rainPosition.xz)), length(dFdy(rainPosition.xz)));
      vec2 lava = (vMapUv - vec2(${lavaX}, ${lavaY})) / ${lavaSize};
      bool isLava = all(greaterThanEqual(lava, vec2(0.0))) && all(lessThanEqual(lava, vec2(1.0)));
      vec2 cell = floor(rainPosition.xz - rainNormal.xz * 0.001);
      vec2 roofUv = (cell - rainOrigin + 0.5) / ${PRECIPITATION_GRID}.0;
      vec2 fromCenter = abs(roofUv - 0.5);
      float fade = 1.0 - smoothstep(0.34, 0.49, max(fromCenter.x, fromCenter.y));
      if (!isLava && fade > 0.0 && rainNormal.y > -0.05) {
        float ceiling = texture2D(rainCeiling, roofUv).r;
        float exposure = fade * smoothstep(-0.96, -0.14, rainPosition.y - ceiling);
        if (exposure > 0.0) {
          float up = max(0.0, rainNormal.y);
          float levelTop = smoothstep(0.91, 0.998, up);
          float variation = groundRainNoise(rainPosition.xz * 0.88) * 0.74 +
            groundRainNoise(rainPosition.xz * 2.5) * 0.26;
          if (groundRainDetail > 0.0) {
            float runoff = groundRainNoise(vec2(dot(rainPosition.xz, vec2(.78, .63)) * 4.2, rainPosition.y * .52));
            variation = mix(variation, runoff, (1.0 - up) * .62);
          }
          damp = groundWetness * exposure * mix(0.22, 1.0, up);
          pools = damp * levelTop * smoothstep(0.57, 0.72, variation + groundWetness * 0.09);
          if (groundRainfall > 0.025 && levelTop > 0.0) {
            if (groundRainDetail > 0.0) {
              float drops = wetFilmDrops(rainPosition.xz, footprint, 2.6);
              if (groundRainDetail > 1.0) drops += .64 * wetFilmDrops(rainPosition.xz + vec2(15.3, 5.7), footprint, 4.6);
              impacts = drops * levelTop * exposure * mix(.18, 1.1, pools);
            } else {
              impacts = groundRainImpact(rainPosition.xz, footprint) * levelTop * exposure *
                smoothstep(0.02, 0.43, groundRainfall) * mix(0.48, 1.0, variation);
            }
          }
          diffuseColor.rgb *= 1.0 - damp * mix(0.23, 0.49, variation) - pools * 0.14;
        }
      }
    }
  #endif
`

const shine = `
  if (damp > 0.0) {
    vec3 towardEye = normalize(cameraPosition - rainPosition);
    float facing = max(dot(towardEye, normalize(rainNormal)), 0.0);
    float grazing = pow(1.0 - facing, 3.5);
    float sheen = pools * (0.12 + grazing * 0.58) + damp * grazing * 0.075;
    if (groundRainDetail > 0.0) sheen += damp * grazing * (.09 + .12 * pools);
    vec3 mirrored = groundRainSky;
    #ifdef SCREEN_REFLECTIONS
      vec4 traced = screenMirror(-vViewPosition, nonPerturbedNormal);
      mirrored = mix(mirrored, traced.rgb, traced.a);
      sheen = mix(sheen, max(sheen, pools * 0.62), traced.a);
    #endif
    outgoingLight = mix(outgoingLight, mirrored, sheen) +
      vec3(0.19, 0.25, 0.30) * impacts * (0.42 + groundRainDaylight * 0.58);
  }
`

/**
 * Apply wet color, sky sheen and short impact rings to exposed terrain in either quality mode. With screen-space
 * reflections compiled in, the sheen mirrors traced geometry instead of only the horizon color.
 */
export function applyGroundRain(material: Material, roof: Precipitation['ground'],
  atmosphere: ReturnType<typeof makeAtmosphere>, groundWetness: { value: number }) {
  const previous = material.onBeforeCompile
  material.onBeforeCompile = (shader, renderer) => {
    previous.call(material, shader, renderer)
    Object.assign(shader.uniforms, roof, {
      groundWetness,
      groundRainfall: atmosphere.rainfall,
      groundRainClock: atmosphere.clock,
      groundRainDaylight: atmosphere.daylight,
      groundRainSky: atmosphere.horizon,
      groundRainDetail: atmosphere.weatherDetail,
      groundRainAnimation: atmosphere.weatherAnimation,
    })
    shader.vertexShader = varyings + shader.vertexShader.replace('#include <project_vertex>', `
      #include <project_vertex>
      rainPosition = (modelMatrix * vec4(transformed, 1.0)).xyz;
      rainNormal = normalize(mat3(modelMatrix) * objectNormal);
    `)
    shader.fragmentShader = varyings + ground + shader.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>\n${coverage}`)
      .replace('#include <roughnessmap_fragment>', `
        #include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.21, damp * 0.56 + pools * 0.34);
      `)
      .replace('#include <opaque_fragment>', `${shine}\n#include <opaque_fragment>`)
  }
}
