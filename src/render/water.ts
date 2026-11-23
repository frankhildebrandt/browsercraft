import { Color, DoubleSide, Matrix4, ShaderMaterial, Vector2 } from 'three'
import { WIDTH } from '../world/grid'
import { OVERVIEW_WATER_DEPTH } from '../world/terrain-overview'
import { skyLight } from './environment'
import type { makeAtmosphere } from './environment'
import { WATER_PLANE } from './reflection'
import { waterOptics } from './underwater'
import type { UnderwaterView } from './underwater'

const vertex = `
  uniform mat4 reflectionMatrix;
  attribute float waterDepth;
  attribute vec3 waterFlow;
  varying vec3 surface;
  varying vec3 faceNormal;
  varying vec4 reflectionUV;
  varying float depth;
  varying float fogDepth;
  varying vec3 motion;

  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vec4 view = viewMatrix * world;
    surface = world.xyz;
    faceNormal = normal;
    reflectionUV = reflectionMatrix * world;
    depth = waterDepth;
    fogDepth = -view.z;
    motion = waterFlow;
    gl_Position = projectionMatrix * view;
  }
`

const fragment = `
  ${skyLight}
  ${waterOptics}
  uniform float clock;
  uniform vec2 airWind;
  uniform vec2 seaFrameOffset;
  uniform float seaFrameBlend;
  uniform vec2 waterViewport;
  uniform vec2 waterProjection;
  uniform float rainfall;
  uniform bool isUnderwater;
  uniform float eyeWaterDepth;
  uniform bool useReflection;
  uniform sampler2D reflection;
  uniform vec3 fogColor;
  uniform float fogNear;
  uniform float fogFar;
  uniform float reflectionHeight;
  uniform float coastMapWidth;
  uniform bool useCoastDepth;
  uniform sampler2D coastDepth;
  uniform sampler2D chunkCoverage;
  varying vec3 surface;
  varying vec3 faceNormal;
  varying vec4 reflectionUV;
  varying float depth;
  varying float fogDepth;
  varying vec3 motion;

  vec2 wave(vec2 p, vec2 direction, float frequency, float speed, float amplitude) {
    float phase = dot(p, direction) * frequency + clock * speed;
    float coverage = 1.0 - smoothstep(0.75, 3.15, fwidth(phase));
    return direction * cos(phase) * amplitude * coverage;
  }

  vec2 wavePoint(vec2 position, vec2 flow) {
    vec2 p = position - flow * (clock * 0.88);
    return p + 0.36 * sin(vec2(p.y * 0.33 + p.x * 0.08 + clock * 0.22, p.x * 0.27 - p.y * 0.11 - clock * 0.21));
  }

  vec2 surfaceSlope(vec2 position, vec2 p, float ocean) {
    vec2 slope = wave(p, vec2(0.8, 0.6), 1.6, -1.38, 0.075)
      + wave(p, vec2(-0.4, 0.92), 2.9, -2.03, 0.047)
      + wave(p, vec2(0.94, -0.34), 5.7, -2.51, 0.024)
      + wave(p, vec2(-0.71, -0.71), 11.6, 3.2, 0.010);
    slope += wave(p, vec2(0.87, 0.49), 0.49, -1.2, 0.041) * ocean;
    float gust = length(airWind);
    vec2 wind = airWind / max(gust, 0.001);
    slope += wave(p, wind, 1.25, -2.4, (0.19 + ocean * 0.13) * gust);
    if (rainfall > 0.05) {
      vec2 impact = position * 4.0;
      float age = fract(clock * 2.3 + fract(sin(dot(floor(impact), vec2(15.31, 47.73))) * 14307.12));
      vec2 radial = fract(impact) - 0.5;
      float circle = length(radial);
      float ripple = sin((circle - age * 0.48) * 69.0)
        * (1.0 - smoothstep(0.012, 0.09, abs(circle - age * 0.48))) * (1.0 - age);
      slope += radial * ripple * rainfall * 0.29;
    }
    return slope;
  }

  float sunGlint(vec3 normal, vec3 eye) {
    vec3 halfVector = normalize(eye + sunDirection);
    return pow(max(dot(normal, halfVector), 0.0), 150.0);
  }

  void main() {
    vec3 toEye = cameraPosition - surface;
    float viewDepth = fogDepth;
    if (depth < 0.0) {
      // Intersect the ocean plane analytically, keeping large triangles stable when the camera rebases.
      vec2 screen = gl_FragCoord.xy / waterViewport * 2.0 - 1.0;
      vec3 viewRay = normalize(vec3(screen / waterProjection, -1.0));
      vec3 ray = transpose(mat3(viewMatrix)) * viewRay;
      float travel = max(0.0001, abs(reflectionHeight - cameraPosition.y)) / max(0.0001, abs(ray.y));
      toEye = -ray * travel;
      viewDepth = -viewRay.z * travel;
    }
    // Use the same optical depth range for chunk water, the overview and the open sea.
    vec2 waterPosition = cameraPosition.xz - toEye.xz;
    float waterColumn = min(abs(depth), ${OVERVIEW_WATER_DEPTH}.0);
    if (depth < 0.0 && useCoastDepth) {
      vec2 uv = waterPosition / coastMapWidth + 0.5;
      if (all(greaterThanEqual(uv, vec2(0.0))) && all(lessThan(uv, vec2(1.0)))) {
        if (texture2D(chunkCoverage, uv).r > 0.5) discard;
        vec2 texels = vec2(textureSize(coastDepth, 0));
        vec2 sampleUV = (uv * (texels - 1.0) + 0.5) / texels;
        waterColumn = texture2D(coastDepth, sampleUV).r * ${OVERVIEW_WATER_DEPTH}.0;
      }
    }
    bool above = cameraPosition.y > surface.y;
    vec3 eye = normalize(toEye);
    float ocean = smoothstep(6.0, 17.0, waterColumn);
    vec2 p = wavePoint(waterPosition, motion.xy);
    vec2 slope = vec2(0.0);
    if (seaFrameBlend < 1.0) slope = surfaceSlope(waterPosition, p, ocean) * (1.0 - seaFrameBlend);
    if (seaFrameBlend > 0.0) {
      // Sample each stationary wave field before blending its slope in island space.
      vec2 openSea = seaFrameOffset - waterPosition;
      slope -= surfaceSlope(openSea, wavePoint(openSea, -motion.xy), ocean) * seaFrameBlend;
    }
    float isTop = step(0.5, faceNormal.y);
    vec3 surfaceNormal = depth < 0.0 ? vec3(0.0, 1.0, 0.0) : normalize(cross(dFdx(surface), dFdy(surface)));
    if (surfaceNormal.y < 0.0) surfaceNormal = -surfaceNormal;
    vec3 normal = normalize(mix(faceNormal, surfaceNormal - vec3(slope.x, 0.0, slope.y), isTop));
    if (!gl_FrontFacing) normal = -normal;
    float facing = max(dot(normal, eye), 0.0);
    if (isUnderwater) {
      float transmission = airWindow(facing, waterLens(eyeWaterDepth)) * waterTransmission(length(toEye));
      vec3 color = fogColor * mix(0.72, 1.06, facing);
      float haze = smoothstep(fogNear, fogFar, viewDepth);
      gl_FragColor = vec4(color, 1.0 - transmission * (1.0 - haze));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb = mix(gl_FragColor.rgb, linearToOutputTexel(vec4(fogColor, 1.0)).rgb, haze);
      return;
    }
    vec3 reflectedRay = reflect(-eye, normal);
    vec3 reflected = skyRadiance(skyRay(reflectedRay));
    if (above && isTop > 0.5 && useReflection && reflectionUV.w > 0.0 && abs(surface.y - reflectionHeight) < 0.08) {
      vec2 uv = reflectionUV.xy / reflectionUV.w + slope * (0.08 + 0.1 * (1.0 - facing));
      vec2 edge = min(uv, 1.0 - uv);
      float blend = smoothstep(0.0, 0.075, min(edge.x, edge.y));
      reflected = mix(reflected, texture2D(reflection, clamp(uv, 0.0, 1.0)).rgb, blend);
    }
    float fresnel = 0.025 + 0.975 * pow(1.0 - facing, 5.0);
    if (!above) fresnel *= 0.35;
    float travel = max(waterColumn - 0.1, 0.3) / max(0.44, facing);
    float absorption = 1.0 - exp(-travel * 0.18) * (1.0 - ocean);
    vec3 shallowWater = vec3(0.12, 0.33, 0.26);
    vec3 deepWater = mix(vec3(0.022, 0.105, 0.14), vec3(0.016, 0.072, 0.131), ocean);
    vec3 water = mix(shallowWater, deepWater, absorption) * mix(0.40, 1.0, daylight);
    float glint = sunGlint(normal, eye);
    if (seaFrameBlend > 0.0) {
      vec3 halfTurn = vec3(-1.0, 1.0, -1.0);
      glint = mix(glint, sunGlint(normal * halfTurn, eye * halfTurn), seaFrameBlend);
    }
    float highlight = glint * smoothstep(0.0, 0.22, sunDirection.y) * (1.0 - cloudiness * 0.83);
    vec3 color = mix(water, reflected, fresnel) + vec3(1.36, 1.07, 0.71) * highlight * isTop;
    // Light reflected by the bottom crosses the water column twice.
    float bottomVisibility = 0.76 * waterTransmission(travel * 2.0) * (1.0 - smoothstep(4.0, 16.0, travel));
    float opacity = 1.0 - bottomVisibility * (1.0 - fresnel);
    float fall = step(0.75, motion.z) * (1.0 - isTop);
    float tumble = surface.y * 4.8 + clock * 12.0;
    float band = sin(dot(p, vec2(26.2, 35.8)) + sin(tumble) * 0.46);
    float streak = pow(max(0.0, band), 4.0) * (0.65 + 0.35 * sin(tumble * 1.9)) * fall;
    float shore = smoothstep(0.25, 0.75, waterColumn) * (1.0 - smoothstep(1.3, 3.1, waterColumn));
    shore *= 1.0 - smoothstep(0.15, 0.5, abs(surface.y - reflectionHeight));
    float lace = sin(dot(p, vec2(5.9, 7.4)) + sin(p.x * 8.4 - p.y * 6.2) * 0.52 - clock * 1.95);
    float foam = isTop * (smoothstep(0.62, 0.93, 0.5 + 0.5 * sin(p.x * 29.0 + sin(p.y * 31.0))) * motion.z
      + shore * smoothstep(0.67, 0.96, lace) * 0.34);
    color += mix(0.34, 1.0, daylight) * (vec3(0.23, 0.36, 0.40) * streak + vec3(0.50, 0.58, 0.60) * foam);
    opacity = mix(opacity, 0.53 + streak * 0.26, fall * 0.78);
    opacity = mix(opacity, 0.81, foam);
    float mist = max(mistAmount(), localHaze);
    float horizonMix = ocean * float(above) * step(35.0, fogFar) * (1.0 - mist);
    float fog = smoothstep(fogNear, mix(fogFar, max(fogFar, 158.0), horizonMix), viewDepth);
    vec3 skyHorizon = skyRadiance(skyRay(normalize(vec3(-eye.x, 0.0001, -eye.z))));
    gl_FragColor = vec4(mix(color, mix(fogColor, skyHorizon, horizonMix), fog), mix(opacity, 1.0, fog));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    // Three.js composites mesh fog after output conversion. Match its color on the water horizon.
    gl_FragColor.rgb = mix(gl_FragColor.rgb, linearToOutputTexel(vec4(fogColor, 1.0)).rgb, fog * mist);
  }
`

export function makeWater(atmosphere: ReturnType<typeof makeAtmosphere>, water: UnderwaterView) {
  return new ShaderMaterial({
    name: 'Würfelwild water',
    transparent: true, depthWrite: false, side: DoubleSide, forceSinglePass: true,
    uniforms: {
      ...atmosphere,
      clock: { value: 0 },
      seaFrameOffset: { value: new Vector2() }, seaFrameBlend: { value: 0 },
      waterViewport: { value: new Vector2(1, 1) }, waterProjection: { value: new Vector2(1, 1) },
      isUnderwater: water.active, eyeWaterDepth: water.depth,
      fogColor: { value: new Color() }, fogNear: { value: 30 }, fogFar: { value: 90 },
      reflectionHeight: { value: WATER_PLANE },
      coastMapWidth: { value: WIDTH },
      useCoastDepth: { value: false }, coastDepth: { value: null }, chunkCoverage: { value: null },
      reflection: { value: null }, reflectionMatrix: { value: new Matrix4() }, useReflection: { value: false },
    },
    vertexShader: vertex, fragmentShader: fragment,
  })
}
