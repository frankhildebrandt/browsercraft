import { Color, DoubleSide, Matrix4, ShaderMaterial } from 'three'
import { MAX } from '../world/grid'
import { skyLight } from './environment'
import type { makeAtmosphere } from './environment'
import { WATER_PLANE } from './reflection'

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
  uniform float clock;
  uniform bool useReflection;
  uniform sampler2D reflection;
  uniform vec3 fogColor;
  uniform float fogNear;
  uniform float fogFar;
  uniform float reflectionHeight;
  uniform float islandRadius;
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

  void main() {
    bool above = cameraPosition.y > surface.y;
    vec3 eye = normalize(cameraPosition - surface);
    float coast = max(abs(surface.x), abs(surface.z));
    float ocean = smoothstep(islandRadius - 3.0, islandRadius + 24.0, coast);
    vec2 p = surface.xz - motion.xy * (clock * 0.88);
    p += 0.36 * sin(vec2(p.y * 0.33 + p.x * 0.08 + clock * 0.22, p.x * 0.27 - p.y * 0.11 - clock * 0.21));
    vec2 slope = wave(p, vec2(0.8, 0.6), 1.6, -1.38, 0.075)
      + wave(p, vec2(-0.4, 0.92), 2.9, -2.03, 0.047)
      + wave(p, vec2(0.94, -0.34), 5.7, -2.51, 0.024)
      + wave(p, vec2(-0.71, -0.71), 11.6, 3.2, 0.010);
    slope += wave(p, vec2(0.87, 0.49), 0.49, -1.2, 0.041) * ocean;
    float isTop = step(0.5, faceNormal.y);
    vec3 surfaceNormal = normalize(cross(dFdx(surface), dFdy(surface)));
    if (surfaceNormal.y < 0.0) surfaceNormal = -surfaceNormal;
    vec3 normal = normalize(mix(faceNormal, surfaceNormal - vec3(slope.x, 0.0, slope.y), isTop));
    if (!gl_FrontFacing) normal = -normal;
    float facing = max(dot(normal, eye), 0.0);
    vec3 reflectedRay = reflect(-eye, normal);
    vec3 reflected = skyRadiance(reflectedRay);
    if (above && isTop > 0.5 && useReflection && reflectionUV.w > 0.0 && abs(surface.y - reflectionHeight) < 0.08) {
      vec2 uv = reflectionUV.xy / reflectionUV.w + slope * (0.08 + 0.1 * (1.0 - facing));
      vec2 edge = min(uv, 1.0 - uv);
      float blend = smoothstep(0.0, 0.075, min(edge.x, edge.y));
      reflected = mix(reflected, texture2D(reflection, clamp(uv, 0.0, 1.0)).rgb, blend);
    }
    float fresnel = 0.025 + 0.975 * pow(1.0 - facing, 5.0);
    if (!above) fresnel *= 0.35;
    float travel = max(depth - 0.1, 0.3) / max(0.44, facing);
    float absorption = 1.0 - exp(-travel * 0.18);
    vec3 shallowWater = vec3(0.12, 0.33, 0.26);
    vec3 deepWater = mix(vec3(0.022, 0.105, 0.14), vec3(0.016, 0.072, 0.131), ocean);
    vec3 water = mix(shallowWater, deepWater, absorption) * mix(0.40, 1.0, daylight);
    vec3 halfVector = normalize(eye + sunDirection);
    float highlight = pow(max(dot(normal, halfVector), 0.0), 150.0) * smoothstep(0.0, 0.22, sunDirection.y);
    vec3 color = mix(water, reflected, fresnel) + vec3(1.36, 1.07, 0.71) * highlight * isTop;
    float opacity = mix(0.25 + absorption * 0.70, 1.0, fresnel);
    float fall = step(0.75, motion.z) * (1.0 - isTop);
    float tumble = surface.y * 4.8 + clock * 12.0;
    float band = sin(dot(p, vec2(26.2, 35.8)) + sin(tumble) * 0.46);
    float streak = pow(max(0.0, band), 4.0) * (0.65 + 0.35 * sin(tumble * 1.9)) * fall;
    float shore = smoothstep(islandRadius - 37.0, islandRadius - 18.0, coast) * (1.0 - smoothstep(1.3, 3.1, depth));
    float lace = sin(dot(p, vec2(5.9, 7.4)) + sin(p.x * 8.4 - p.y * 6.2) * 0.52 - clock * 1.95);
    float foam = isTop * (smoothstep(0.62, 0.93, 0.5 + 0.5 * sin(p.x * 29.0 + sin(p.y * 31.0))) * motion.z
      + shore * smoothstep(0.67, 0.96, lace) * 0.34);
    color += mix(0.34, 1.0, daylight) * (vec3(0.23, 0.36, 0.40) * streak + vec3(0.50, 0.58, 0.60) * foam);
    opacity = mix(opacity, 0.53 + streak * 0.26, fall * 0.78);
    opacity = mix(opacity, 0.81, foam);
    float horizonMix = ocean * float(above) * step(35.0, fogFar);
    float fog = smoothstep(fogNear, mix(fogFar, max(fogFar, 158.0), horizonMix), fogDepth);
    vec3 skyHorizon = skyRadiance(normalize(vec3(-eye.x, 0.0001, -eye.z)));
    gl_FragColor = vec4(mix(color, mix(fogColor, skyHorizon, horizonMix), fog), mix(opacity, 1.0, fog));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export function makeWater(atmosphere: ReturnType<typeof makeAtmosphere>) {
  return new ShaderMaterial({
    name: 'Würfelwild water',
    transparent: true, depthWrite: false, side: DoubleSide, forceSinglePass: true,
    uniforms: {
      ...atmosphere,
      fogColor: { value: new Color() }, fogNear: { value: 30 }, fogFar: { value: 90 },
      reflectionHeight: { value: WATER_PLANE },
      islandRadius: { value: MAX + 1 },
      reflection: { value: null }, reflectionMatrix: { value: new Matrix4() }, useReflection: { value: false },
    },
    vertexShader: vertex, fragmentShader: fragment,
  })
}
