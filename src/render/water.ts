import { oceanGridGlsl } from 'slop3.js/webgl/ocean-grid'
import { Color, DoubleSide, Matrix4, ShaderMaterial, Vector2 } from 'three'
import { coastDepthGlsl } from 'slop3.js/webgl/coast-depth'
import { planarReflectionGlsl } from 'slop3.js/webgl/planar-reflection'
import { rainRingsGlsl } from 'slop3.js/webgl/rain-rings'
import { refractionWindowGlsl } from 'slop3.js/webgl/refraction-window'
import { fallStreakGlsl, shoreFoamGlsl } from 'slop3.js/webgl/shore-foam'
import { waterBodyGlsl, waterOpacityGlsl } from 'slop3.js/webgl/water-absorption'
import { waterFresnelGlsl, waterGlintGlsl } from 'slop3.js/webgl/water-glint'
import { waterWavesGlsl } from 'slop3.js/webgl/water-waves'
import { windFoamGlsl } from 'slop3.js/webgl/wind-foam'
import { WIDTH } from '../world/grid'
import { OVERVIEW_WATER_DEPTH } from '../world/terrain-overview'
import { skyLight } from './environment'
import type { makeAtmosphere } from './environment'
import { detailRangeShader } from './detail-range'
import type { DetailRange } from './detail-range'
import { WATER_PLANE } from './reflection'
import type { UnderwaterView } from './underwater'
import { volumetricGroundMistShader } from './ground-mist'
import { aerialFogShader } from './aerial-fog'
import type { AerialFogUniforms } from './aerial-fog'
import type { GroundMist } from './ground-mist'
import { terrainLightSampling } from './terrain-lighting'
import type { TerrainLighting } from './terrain-lighting'
import { standaloneVolumeSun } from 'slop3.js/webgl/volume-fog'
import { SEA_GRID_RADIUS, seaDisplacement, seaSwellShader } from './sea-state'

const coastSampling = `
  uniform vec2 islandSize;
  uniform vec2 islandOrigin;
  uniform vec2 coastUvScale;
  uniform bool useCoastDepth;
  uniform sampler2D coastDepth;

  ${coastDepthGlsl}

  float coastWaterColumn(vec2 uv) {
    return s3CoastDepth(coastDepth, uv, coastUvScale, ${OVERVIEW_WATER_DEPTH}.0);
  }
`

const vertex = `
  ${seaDisplacement}
  ${coastSampling}
  uniform mat4 reflectionMatrix;
  attribute float waterDepth;
  attribute vec3 waterFlow;
  attribute float waterSwell;
  attribute float skylight;
  varying vec3 surface;
  varying vec3 faceNormal;
  varying vec4 reflectionUV;
  varying float surfaceLevel;
  varying float depth;
  varying vec3 motion;
  varying float voxelDaylight;

  ${oceanGridGlsl}

  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    float exposure = waterSwell;
    if (waterDepth < 0.0) {
      world.xz = s3OceanGrid(world.xz, position.xz, cameraPosition.xz, modelMatrix[3].xz,
        vec2(modelMatrix[0].x, modelMatrix[2].z), ${2 * SEA_GRID_RADIUS + 2}.0);
      if (useCoastDepth && seaSwell > 0.0) {
        vec2 uv = (world.xz - islandOrigin) / islandSize;
        if (s3OnChart(uv)) exposure *= smoothstep(1.0, 3.0, coastWaterColumn(uv));
      }
    }
    surfaceLevel = world.y;
    reflectionUV = reflectionMatrix * world;
    if (exposure > 0.0 && seaSwell > 0.0) world.y += seaHeight(world.xz) * exposure;
    vec4 view = viewMatrix * world;
    surface = world.xyz;
    faceNormal = normal;
    depth = waterDepth;
    voxelDaylight = skylight;
    motion = waterFlow;
    gl_Position = projectionMatrix * view;
  }
`

const fragment = `
  ${skyLight}
  ${refractionWindowGlsl}
  ${waterBodyGlsl}
  ${waterOpacityGlsl}
  ${waterFresnelGlsl}
  ${waterGlintGlsl}
  ${planarReflectionGlsl}
  ${shoreFoamGlsl}
  ${fallStreakGlsl}
  ${volumetricGroundMistShader}
  ${standaloneVolumeSun}
  ${aerialFogShader}
  ${terrainLightSampling}
  ${seaSwellShader}
  ${coastSampling}
  ${detailRangeShader}
  uniform float clock;
  uniform float rainfall;
  uniform bool isUnderwater;
  uniform float eyeWaterDepth;
  uniform bool useReflection;
  uniform sampler2D reflection;
  uniform vec3 fogColor;
  uniform vec3 shoreTint;
  uniform float reflectionHeight;
  uniform sampler2D chunkCoverage;
  varying vec3 surface;
  varying vec3 faceNormal;
  varying vec4 reflectionUV;
  varying float surfaceLevel;
  varying float depth;
  varying vec3 motion;
  varying float voxelDaylight;

  ${waterWavesGlsl}
  ${rainRingsGlsl}
  ${windFoamGlsl}

  vec2 surfaceSlope(vec2 position, vec2 p, vec2 heading, float ocean) {
    vec2 slope = s3WaveSlope(p, heading, seaDirection, clock, seaChop, ocean);
    return s3RainSlope(slope, position, rainfall, clock, weatherDetail);
  }

  float windFoam(vec2 heading, float crest, float waterColumn, float ocean) {
    return s3WindFoam(heading, crest, waterColumn, ocean, seaFoaminess, seaStorm, clock, weatherDetail);
  }

  float sunGlint(vec3 normal, vec3 eye) {
    return s3SunGlint(skyRay(normal), skyRay(eye), sunDirection);
  }

  void main() {
    vec3 toEye = cameraPosition - surface;
    float fog = aerialFogOpacity(cameraPosition, -toEye);
    vec2 waterPosition = surface.xz;
    float waterColumn = min(abs(depth), ${OVERVIEW_WATER_DEPTH}.0);
    if (depth < 0.0 && useCoastDepth) {
      vec2 uv = (waterPosition - islandOrigin) / islandSize;
      if (s3OnChart(uv)) {
        if (texture2D(chunkCoverage, uv).r > 0.5 && inDetailSection(vec3(waterPosition.x, surfaceLevel - 0.002, waterPosition.y))) discard;
        waterColumn = coastWaterColumn(uv);
        if (waterColumn < 0.01) discard;
      }
    }
    bool above = cameraPosition.y > surface.y;
    // Hide the backs of surface ramps when viewed through water from above.
    if (!isUnderwater && above && faceNormal.y > 0.5 && !gl_FrontFacing) discard;
    vec3 eye = normalize(toEye);
    float ocean = smoothstep(6.0, 17.0, waterColumn);
    float seaLevel = 1.0 - smoothstep(0.04, 0.32, abs(surfaceLevel - reflectionHeight));
    float exposure = seaLevel * smoothstep(0.4, 9.5, waterColumn);
    vec2 p = s3WavePoint(waterPosition, motion.xy, clock);
    vec2 heading = s3SeaHeading(p, seaDirection, seaWindOffset);
    vec3 swell = seaWave(waterPosition, seaWindOffset);
    vec2 slope = surfaceSlope(waterPosition, p, heading, ocean) + swell.xy * exposure;
    float windCrests = windFoam(heading, swell.z, waterColumn, ocean);
    if (seaFrameBlend > 0.0) {
      // Sample each stationary wave field before blending its slope in island space.
      vec2 openSea = seaFrameOffset - waterPosition;
      vec2 warpedSea = s3WavePoint(openSea, -motion.xy, clock);
      vec2 offshoreHeading = s3SeaHeading(warpedSea, seaDirection, offshoreWindOffset);
      vec3 openSwell = seaWave(openSea, offshoreWindOffset);
      slope = mix(slope, -surfaceSlope(openSea, warpedSea, offshoreHeading, ocean) - openSwell.xy * exposure, seaFrameBlend);
      windCrests = mix(windCrests, windFoam(offshoreHeading, openSwell.z, waterColumn, ocean), seaFrameBlend);
    }
    float isTop = step(0.5, faceNormal.y);
    float surfaceStep = step(motion.z, -0.5);
    // Water slopes are triangulated for volume, but the free surface reflects a continuous wave field.
    vec3 surfaceNormal = mix(faceNormal, vec3(0.0, 1.0, 0.0), surfaceStep);
    vec3 normal = normalize(surfaceNormal - vec3(slope.x, 0.0, slope.y) * max(isTop, surfaceStep));
    if (surfaceStep > 0.5 ? !above : !gl_FrontFacing) normal = -normal;
    float facing = max(dot(normal, eye), 0.0);
    vec3 scatter = vec3(0.0);
    if (terrainLightActive && isTop > 0.5) {
      vec3 upper = sampleTerrainLight(surface - vec3(0.0, 0.75, 0.0));
      vec3 middle = sampleTerrainLight(surface - vec3(0.0, 3.75, 0.0));
      vec3 lower = sampleTerrainLight(surface - vec3(0.0, 7.75, 0.0));
      scatter = (upper + middle * 0.66 + lower * 0.48) * mix(1.04, 0.30, daylight);
    }
    if (isUnderwater) {
      float transmission = s3AirWindow(facing, s3WaterIndex(eyeWaterDepth)) * s3WaterTransmission(length(toEye));
      vec3 color = fogColor * mix(0.72, 1.06, facing) + scatter;
      gl_FragColor = vec4(color, 1.0 - transmission * (1.0 - fog));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb = mix(gl_FragColor.rgb, linearToOutputTexel(vec4(fogColor, 1.0)).rgb, fog);
      return;
    }
    vec3 reflectedRay = reflect(-eye, normal);
    vec3 reflected = skyRadiance(skyRay(reflectedRay));
    if (above && isTop > 0.5 && useReflection && abs(surfaceLevel - reflectionHeight) < 0.08) {
      reflected = s3PlanarReflection(reflection, reflected, reflectionUV, slope, facing, seaChop);
    }
    float fresnel = s3WaterFresnel(facing, above);
    float travel = s3WaterTravel(waterColumn, facing);
    vec3 water = s3WaterBody(shoreTint, ocean, seaStorm * seaLevel, travel, daylight);
    float glint = sunGlint(normal, eye);
    if (seaFrameBlend > 0.0) {
      vec3 halfTurn = vec3(-1.0, 1.0, -1.0);
      glint = mix(glint, sunGlint(normal * halfTurn, eye * halfTurn), seaFrameBlend);
    }
    vec3 highlight = s3WaterHighlight(glint, visibleSunFraction(sunDirection.y), cloudiness, solarVeil, lowSun(sunDirection.y));
    vec3 color = mix(water, reflected * mix(1.0, 0.76, seaStorm * seaLevel), fresnel) + highlight * isTop;
    color += vec3(0.53, 0.66, 0.90) * stormFlash * isTop * (fresnel * 0.31 + seaLevel * 0.11);
    float opacity = s3WaterOpacity(travel, fresnel);
    float fall = step(0.2, motion.z) * (1.0 - isTop);
    float streak = s3FallStreak(p, surface.y, clock) * fall;
    float foam = s3ShoreFoam(p, clock, waterColumn, abs(surfaceLevel - reflectionHeight), motion.z, isTop, seaLevel * windCrests);
    color += mix(0.25, 0.93, daylight) * (vec3(0.23, 0.36, 0.40) * streak + vec3(0.59, 0.66, 0.70) * foam);
    opacity = mix(opacity, 0.53 + streak * 0.26, fall * 0.78);
    opacity = max(opacity, 0.81 * foam);
    // Falls catch the light beside them and are brightest along their ribbons.
    scatter += sampleTerrainLight(surface + faceNormal * 0.7) * vec3(0.62, 0.95, 1.18) * fall * (1.2 + streak * 3.6) * mix(1.04, 0.30, daylight);
    // Light from the submerged terrain volume is scattered through the surface.
    color = color * sqrt(voxelDaylight) + scatter * (1.0 - fresnel * 0.75);
    if (volumeFogSteps == 0) {
      float lowFog = groundMistOpacity(cameraPosition, cameraPosition - toEye);
      color = mix(color, groundMistColor, lowFog);
      opacity = mix(opacity, 1.0, lowFog);
    }
    fog *= exteriorFog(voxelDaylight);
    color = compositeVolumeFog(mix(color, fogSkyBackdrop(-eye), fog), cameraPosition, -toEye);
    gl_FragColor = vec4(color, mix(opacity, 1.0, fog));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export function makeWater(atmosphere: ReturnType<typeof makeAtmosphere>, water: UnderwaterView, groundMist: GroundMist,
  lights: TerrainLighting, detail: DetailRange, fog: AerialFogUniforms) {
  return new ShaderMaterial({
    name: 'Browsercraft water',
    transparent: true, depthWrite: false, side: DoubleSide, forceSinglePass: true,
    uniforms: {
      ...atmosphere,
      ...groundMist.uniforms,
      ...fog,
      ...lights.uniforms,
      ...detail.uniforms,
      clock: { value: 0 },
      seaFrameOffset: { value: new Vector2() }, seaFrameBlend: { value: 0 },
      seaDirection: { value: new Vector2(1, 0) }, seaPhase: { value: new Vector2() },
      seaWindOffset: { value: new Vector2() }, offshoreWindOffset: { value: new Vector2() },
      seaSwell: { value: 0 }, seaChop: { value: 0 }, seaFoaminess: { value: 0 }, seaStorm: { value: 0 },
      isUnderwater: water.active, eyeWaterDepth: water.depth,
      shoreTint: { value: new Color().setRGB(.12, .33, .26) }, fogColor: { value: water.haze },
      reflectionHeight: { value: WATER_PLANE },
      islandSize: { value: new Vector2(WIDTH, WIDTH) }, islandOrigin: { value: new Vector2(-WIDTH / 2, -WIDTH / 2) },
      coastUvScale: { value: new Vector2(1, 1) },
      useCoastDepth: { value: false }, coastDepth: { value: null }, chunkCoverage: { value: null },
      reflection: { value: null }, reflectionMatrix: { value: new Matrix4() }, useReflection: { value: false },
    },
    vertexShader: vertex, fragmentShader: fragment,
  })
}
