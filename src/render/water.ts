import { Color, DoubleSide, Matrix4, ShaderMaterial, Vector2 } from 'three'
import { WIDTH } from '../world/grid'
import { OVERVIEW_WATER_DEPTH } from '../world/terrain-overview'
import { skyLight } from './environment'
import type { makeAtmosphere } from './environment'
import { detailRangeShader } from './detail-range'
import type { DetailRange } from './detail-range'
import { WATER_PLANE } from './reflection'
import { waterOptics } from './underwater'
import type { UnderwaterView } from './underwater'
import { volumetricGroundMistShader } from './ground-mist'
import { aerialFogShader } from './aerial-fog'
import type { AerialFogUniforms } from './aerial-fog'
import type { GroundMist } from './ground-mist'
import { terrainLightSampling } from './terrain-lighting'
import type { TerrainLighting } from './terrain-lighting'
import { standaloneVolumeSun } from './volumetric-fog'
import { SEA_GRID_RADIUS, seaDisplacement, seaSwellShader } from './sea-state'

const coastSampling = `
  uniform vec2 islandSize;
  uniform vec2 islandOrigin;
  uniform vec2 coastUvScale;
  uniform bool useCoastDepth;
  uniform sampler2D coastDepth;

  bool onIslandMap(vec2 uv) {
    return all(greaterThanEqual(uv, vec2(0.0))) && all(lessThan(uv, vec2(1.0)));
  }

  float coastWaterColumn(vec2 uv) {
    vec2 texels = vec2(textureSize(coastDepth, 0));
    vec2 sampleUV = (uv * coastUvScale * (texels - 1.0) + 0.5) / texels;
    return texture2D(coastDepth, sampleUV).r * ${OVERVIEW_WATER_DEPTH}.0;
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

  vec2 oceanGrid(vec2 world, vec2 cell) {
    // Keep a one-block grid around the camera, with a flat border extending to the horizon.
    vec2 halfSize = vec2(modelMatrix[0].x, modelMatrix[2].z) * 0.5;
    vec2 center = modelMatrix[3].xz;
    vec2 nearGrid = floor(cameraPosition.xz) + round(cell * ${2 * SEA_GRID_RADIUS + 2}.0);
    return mix(clamp(nearGrid, center - halfSize, center + halfSize), world, step(vec2(0.499), abs(cell)));
  }

  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    float exposure = waterSwell;
    if (waterDepth < 0.0) {
      world.xz = oceanGrid(world.xz, position.xz);
      if (useCoastDepth && seaSwell > 0.0) {
        vec2 uv = (world.xz - islandOrigin) / islandSize;
        if (onIslandMap(uv)) exposure *= smoothstep(1.0, 3.0, coastWaterColumn(uv));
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
  ${waterOptics}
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

  float ripple(float phase) {
    float coverage = 1.0 - smoothstep(0.75, 3.15, fwidth(phase));
    return cos(phase) * coverage;
  }

  vec2 wave(vec2 p, vec2 direction, float frequency, float speed, float amplitude) {
    return direction * (ripple(dot(p, direction) * frequency + clock * speed) * amplitude);
  }

  vec2 wavePoint(vec2 position, vec2 flow) {
    vec2 p = position - flow * (clock * 0.88);
    return p + 0.36 * sin(vec2(p.y * 0.33 + p.x * 0.08 + clock * 0.22, p.x * 0.27 - p.y * 0.11 - clock * 0.21));
  }

  vec2 rainRings(vec2 p, float rate) {
    vec2 cell = floor(p);
    float seed = fract(sin(dot(cell, vec2(17.31, 51.18))) * 12364.93);
    float age = fract(clock * (rate + .34 * seed) + seed * 17.3);
    float center = .26 + .48 * seed;
    vec2 delta = fract(p) - vec2(center, .88 - center);
    float radius = length(delta);
    float front = radius - age * .44;
    float ring = cos(front * 53.0) * (1.0 - smoothstep(.012, .066, abs(front)));
    float coverage = 1.0 - smoothstep(.3, 1.7, fwidth(p.x) + fwidth(p.y));
    float drops = smoothstep(seed - .10, seed + .07, rainfall);
    return delta / max(radius, .025) * ring * drops * coverage * (1.0 - age) * .072;
  }

  vec2 surfaceSlope(vec2 position, vec2 p, vec2 heading, float ocean) {
    vec2 slope = wave(p, vec2(0.8, 0.6), 1.6, -1.38, 0.075)
      + wave(p, vec2(-0.4, 0.92), 2.9, -2.03, 0.047)
      + wave(p, vec2(0.94, -0.34), 5.7, -2.51, 0.024)
      + wave(p, vec2(-0.71, -0.71), 11.6, 3.2, 0.010);
    slope *= mix(0.38, 0.92, seaChop);
    slope += seaDirection * (ripple(heading.x * 1.45 - clock * 2.6) * (0.068 + ocean * 0.17) * seaChop);
    if (rainfall > 0.05) {
      vec2 impact = position * 4.0;
      vec2 cell = floor(impact);
      float seed = fract(sin(dot(cell, vec2(15.31, 47.73))) * 14307.12);
      float age = fract(clock * 2.3 + seed * 12.0);
      vec2 radial = fract(impact) - 0.5;
      float circle = length(radial);
      float ring = circle - age * 0.48;
      float ripple = sin(ring * 69.0) * (1.0 - smoothstep(0.012, 0.075, abs(ring))) * (1.0 - age);
      float density = smoothstep(seed - 0.08, seed + 0.08, rainfall);
      float antialias = 1.0 - smoothstep(0.35, 2.0, fwidth(impact.x) + fwidth(impact.y));
      slope += radial * ripple * density * antialias * mix(0.18, 0.78, rainfall);
      if (weatherDetail > 0.0) slope += rainRings(position * 3.4 + 13.6, 1.64);
      if (weatherDetail > 1.0) slope += rainRings(vec2(-position.y, position.x) * 6.7 - 34.1, 2.6) * .72;
    }
    return slope;
  }

  float windFoam(vec2 heading, float crest, float waterColumn, float ocean) {
    if (seaFoaminess < 0.005) return 0.0;
    float ribbons = sin(heading.x * 0.84 + sin(heading.y * 1.16) * 1.2 - clock * 1.2) * 0.28
      + sin(heading.y * 2.8 + heading.x * 1.4) * 0.21;
    float lace = sin(heading.y * 5.3 + cos(heading.x * 4.1) + clock * 1.4);
    if (weatherDetail > 0.0) ribbons += sin(heading.y * 6.3 + heading.x * .48 - clock * 1.7) * seaStorm * .09;
    float detail = 1.0 - smoothstep(0.35, 1.4, fwidth(heading.x) + fwidth(heading.y));
    float streaks = smoothstep(-0.11, 0.35, ribbons + lace * 0.11 * detail);
    float openSea = smoothstep(0.37, 0.78, crest + ribbons * 0.37) * streaks * ocean;
    float surf = smoothstep(0.25, 1.6, waterColumn) * (1.0 - smoothstep(3.0, 7.8, waterColumn));
    float shoreBreak = smoothstep(0.09, 0.66, crest + ribbons * 0.38) * surf;
    return seaFoaminess * detail * (0.86 * openSea + 0.67 * shoreBreak);
  }

  float sunGlint(vec3 normal, vec3 eye) {
    vec3 halfVector = normalize(skyRay(eye) + sunDirection);
    return pow(max(dot(skyRay(normal), halfVector), 0.0), 150.0);
  }

  void main() {
    vec3 toEye = cameraPosition - surface;
    float fog = aerialFogOpacity(cameraPosition, -toEye);
    vec2 waterPosition = surface.xz;
    float waterColumn = min(abs(depth), ${OVERVIEW_WATER_DEPTH}.0);
    if (depth < 0.0 && useCoastDepth) {
      vec2 uv = (waterPosition - islandOrigin) / islandSize;
      if (onIslandMap(uv)) {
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
    vec2 p = wavePoint(waterPosition, motion.xy);
    vec2 heading = windCoordinates(p, seaWindOffset);
    vec3 swell = seaWave(waterPosition, seaWindOffset);
    vec2 slope = surfaceSlope(waterPosition, p, heading, ocean) + swell.xy * exposure;
    float windCrests = windFoam(heading, swell.z, waterColumn, ocean);
    if (seaFrameBlend > 0.0) {
      // Sample each stationary wave field before blending its slope in island space.
      vec2 openSea = seaFrameOffset - waterPosition;
      vec2 warpedSea = wavePoint(openSea, -motion.xy);
      vec2 offshoreHeading = windCoordinates(warpedSea, offshoreWindOffset);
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
      float transmission = airWindow(facing, waterLens(eyeWaterDepth)) * waterTransmission(length(toEye));
      vec3 color = fogColor * mix(0.72, 1.06, facing) + scatter;
      gl_FragColor = vec4(color, 1.0 - transmission * (1.0 - fog));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb = mix(gl_FragColor.rgb, linearToOutputTexel(vec4(fogColor, 1.0)).rgb, fog);
      return;
    }
    vec3 reflectedRay = reflect(-eye, normal);
    vec3 reflected = skyRadiance(skyRay(reflectedRay));
    if (above && isTop > 0.5 && useReflection && reflectionUV.w > 0.0 && abs(surfaceLevel - reflectionHeight) < 0.08) {
      vec2 uv = reflectionUV.xy / reflectionUV.w + slope * (0.08 + 0.1 * (1.0 - facing));
      vec2 edge = min(uv, 1.0 - uv);
      float blend = smoothstep(0.0, 0.075, min(edge.x, edge.y)) * (1.0 - seaChop * 0.58);
      reflected = mix(reflected, texture2D(reflection, clamp(uv, 0.0, 1.0)).rgb, blend);
    }
    float fresnel = 0.025 + 0.975 * pow(1.0 - facing, 5.0);
    if (!above) fresnel *= 0.35;
    float travel = max(waterColumn - 0.1, 0.3) / max(0.44, facing);
    float absorption = 1.0 - exp(-travel * 0.18) * (1.0 - ocean);
    vec3 shallowWater = shoreTint;
    vec3 deepWater = mix(vec3(0.022, 0.105, 0.14), vec3(0.016, 0.072, 0.131), ocean);
    vec3 water = mix(shallowWater, deepWater, absorption) * mix(0.40, 1.0, daylight);
    water = mix(water, water * vec3(0.52, 0.65, 0.84), seaStorm * seaLevel);
    float glint = sunGlint(normal, eye);
    if (seaFrameBlend > 0.0) {
      vec3 halfTurn = vec3(-1.0, 1.0, -1.0);
      glint = mix(glint, sunGlint(normal * halfTurn, eye * halfTurn), seaFrameBlend);
    }
    float warmth = lowSun(sunDirection.y);
    float highlight = glint * visibleSunFraction(sunDirection.y) * (1.0 - cloudiness * .83) * (1.0 - solarVeil);
    vec3 glintTint = mix(vec3(1.36, 1.07, .71), vec3(1.72, .57, .18), warmth);
    vec3 color = mix(water, reflected * mix(1.0, 0.76, seaStorm * seaLevel), fresnel)
      + glintTint * highlight * isTop;
    color += vec3(0.53, 0.66, 0.90) * stormFlash * isTop * (fresnel * 0.31 + seaLevel * 0.11);
    // Light reflected by the bottom crosses the water column twice.
    float bottomVisibility = 0.76 * waterTransmission(travel * 2.0) * (1.0 - smoothstep(4.0, 16.0, travel));
    float opacity = 1.0 - bottomVisibility * (1.0 - fresnel);
    float fall = step(0.75, motion.z) * (1.0 - isTop);
    float tumble = surface.y * 4.8 + clock * 12.0;
    float band = sin(dot(p, vec2(26.2, 35.8)) + sin(tumble) * 0.46);
    float streak = pow(max(0.0, band), 4.0) * (0.65 + 0.35 * sin(tumble * 1.9)) * fall;
    float shore = smoothstep(0.25, 0.75, waterColumn) * (1.0 - smoothstep(1.3, 3.1, waterColumn));
    shore *= 1.0 - smoothstep(0.15, 0.5, abs(surfaceLevel - reflectionHeight));
    float lace = sin(dot(p, vec2(5.9, 7.4)) + sin(p.x * 8.4 - p.y * 6.2) * 0.52 - clock * 1.95);
    float foam = isTop * (smoothstep(0.62, 0.93, 0.5 + 0.5 * sin(p.x * 29.0 + sin(p.y * 31.0))) * motion.z
      + shore * smoothstep(0.67, 0.96, lace) * 0.34);
    foam = min(1.0, foam + isTop * seaLevel * windCrests);
    color += mix(0.25, 0.93, daylight) * (vec3(0.23, 0.36, 0.40) * streak + vec3(0.59, 0.66, 0.70) * foam);
    opacity = mix(opacity, 0.53 + streak * 0.26, fall * 0.78);
    opacity = max(opacity, 0.81 * foam);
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
