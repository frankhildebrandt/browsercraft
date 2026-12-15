import { filmDropsGlsl, rainImpactGlsl } from 'slop3.js/webgl/rain-impacts'
import { skyNoiseGlsl, wetGroundGlsl, wetSheenGlsl } from 'slop3.js/webgl/wet-ground'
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

  ${skyNoiseGlsl}
  ${wetGroundGlsl}
  ${wetSheenGlsl}
  ${rainImpactGlsl}
  ${filmDropsGlsl}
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
          S3WetGround wet = s3WetGround(rainPosition, rainNormal.y, groundWetness, exposure, groundRainDetail);
          damp = wet.damp;
          pools = wet.pools;
          if (groundRainfall > 0.025 && wet.level > 0.0) {
            if (groundRainDetail > 0.0) {
              float drops = s3FilmDrops(rainPosition.xz, footprint, 2.6, groundRainAnimation, groundRainfall);
              if (groundRainDetail > 1.0) {
                drops += .64 * s3FilmDrops(rainPosition.xz + vec2(15.3, 5.7), footprint, 4.6, groundRainAnimation, groundRainfall);
              }
              impacts = drops * wet.level * exposure * mix(.18, 1.1, pools);
            } else {
              impacts = s3RainImpact(rainPosition.xz, footprint, groundRainClock, groundRainfall) * wet.level * exposure *
                smoothstep(0.02, 0.43, groundRainfall) * mix(0.48, 1.0, wet.variation);
            }
          }
          diffuseColor.rgb *= s3WetAlbedo(damp, pools, wet.variation);
        }
      }
    }
  #endif
`

const shine = `
  if (damp > 0.0) {
    vec3 towardEye = normalize(cameraPosition - rainPosition);
    float facing = max(dot(towardEye, normalize(rainNormal)), 0.0);
    float sheen = s3WetSheen(facing, damp, pools, groundRainDetail);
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
