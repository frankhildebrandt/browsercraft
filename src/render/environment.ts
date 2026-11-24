import { BackSide, Color, Mesh, ShaderMaterial, SphereGeometry, Vector2, Vector3 } from 'three'
import { waterOptics } from './underwater'
import type { UnderwaterView } from './underwater'
import { skyEvents } from './sky-events'
import { skyPresets } from '../world/night-sky'
import { volumetricGroundMistShader } from './ground-mist'
import type { GroundMist } from './ground-mist'
import { standaloneVolumeSun } from './volumetric-fog'

export function makeAtmosphere() {
  return {
    solarVeil: { value: 0 },
    topColor: { value: new Color() },
    horizon: { value: new Color() },
    sunDirection: { value: new Vector3() },
    daylight: { value: 1 },
    weatherDetail: { value: 0 },
    weatherAnimation: { value: 0 },
    clock: { value: 0 },
    cloudiness: { value: .06 },
    stormFlash: { value: 0 },
    weatherMist: { value: 0 },
    localHaze: { value: 0 },
    seaMist: { value: 0 },
    mistColor: { value: new Color() },
    airWind: { value: new Vector2() },
    cloudDrift: { value: new Vector2() },
    skyOrigin: { value: new Vector2() },
    skyRotation: { value: new Vector2(1, 0) },
    lightningHeading: { value: new Vector2(0, 1) },
    rainfall: { value: 0 },
    ash: { value: 0 },
    embers: { value: 0 },
    starLight: { value: 0 },
    skyEffect: { value: 0 },
    skyStrength: { value: 0 },
    skyPriority: { value: 0 },
    skyHeading: { value: new Vector2(0, -1) },
    skyVariant: { value: .5 },
    moonPhase: { value: .5 },
  }
}

export type Atmosphere = ReturnType<typeof makeAtmosphere>

export const skyLight = `
  uniform vec3 topColor;
  uniform vec3 horizon;
  uniform vec3 sunDirection;
  uniform float daylight;
  uniform float solarVeil;
  uniform float cloudiness;
  uniform float stormFlash;
  uniform float weatherMist;
  uniform float weatherDetail;
  uniform float localHaze;
  uniform float seaMist;
  uniform vec3 mistColor;
  uniform vec2 skyRotation;

  float mistAmount() {
    return smoothstep(0.11, 0.82, weatherMist);
  }

  vec3 skyRay(vec3 ray) {
    float c = skyRotation.x, s = skyRotation.y;
    return vec3(c * ray.x - s * ray.z, ray.y, s * ray.x + c * ray.z);
  }

  vec3 skyRadiance(vec3 ray) {
    float height = max(ray.y, 0.0);
    float facing = max(dot(ray, sunDirection), 0.0);
    float sunAboveHorizon = smoothstep(-0.09, 0.18, sunDirection.y);
    vec3 air = mix(horizon, topColor, pow(height, 0.46));
    float light = (1.0 - 0.86 * cloudiness) * (1.0 - solarVeil * .88);
    air += vec3(0.44, 0.23, 0.09) * pow(facing, 9.0) * sunAboveHorizon * light;
    air += vec3(1.0, 0.71, 0.41) * pow(facing, 65.0) * sunAboveHorizon * 0.27 * light;
    if (weatherDetail > 0.0) {
      float evening = smoothstep(-.06, .03, sunDirection.y) * (1.0 - smoothstep(.04, .38, sunDirection.y));
      air += vec3(.19, .069, .022) * exp(-height * 6.2) * pow(facing, 3.2) * evening * light;
    }
    return air + vec3(0.18, 0.23, 0.33) * stormFlash;
  }

  vec3 skyMistTint(vec3 ray) {
    return mix(mistColor, topColor, smoothstep(0.01, 0.72, ray.y) * 0.47);
  }

  float skyMistCoverage(vec3 ray) {
    float zenith = smoothstep(0.015, 0.66, ray.y);
    float weatherVeil = mistAmount() * mix(1.0, 0.55, zenith);
    float horizonVeil = localHaze * (1.0 - smoothstep(0.0, 0.19, ray.y));
    return max(max(weatherVeil, horizonVeil), seaMist);
  }

  vec3 fogSkyBackdrop(vec3 ray) {
    return mix(skyRadiance(skyRay(ray)), skyMistTint(ray), skyMistCoverage(ray));
  }
`

const skyFragment = `
  ${skyLight}
  ${waterOptics}
  ${volumetricGroundMistShader}
  ${standaloneVolumeSun}
  uniform bool detailed;
  uniform bool isUnderwater;
  uniform float eyeWaterDepth;
  uniform float waterSkyExposure;
  uniform vec3 underwaterHaze;
  uniform vec2 cloudDrift;
  uniform vec2 skyOrigin;
  uniform vec2 lightningHeading;
  uniform float starLight;
  uniform float ash;
  uniform float embers;
  uniform float clock;
  varying vec3 vDirection;

  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }

  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1,0)), f.x),
      mix(hash(i + vec2(0,1)), hash(i + 1.0), f.x), f.y);
  }

  float cloudShape(vec2 p) {
    mat2 swirl = mat2(1.7, -1.18, 1.18, 1.7);
    float density = noise(p) * 0.54 + noise(swirl * p + 8.2) * 0.28
      + noise(swirl * swirl * p - 3.4) * 0.12 + noise(p * 7.93) * 0.06;
    if (weatherDetail > 0.0) density += (noise(swirl * p * 7.9 + 21.0) - .5) * .072;
    if (weatherDetail > 1.0) density += (noise(p * 26.1 - 7.0) - .5) * .029;
    return density;
  }

  vec3 highClouds(vec3 color, vec3 ray, float facing) {
    float height = max(ray.y, 0.0);
    vec2 p = ray.xz / (height + .14);
    vec2 drift = skyOrigin * .013 - cloudDrift * .67;
    vec2 filaments = vec2(p.x * 2.2 + p.y * 1.7, p.y * 5.2 - p.x * 2.3) + drift + 27.5;
    float veil = smoothstep(.56, .75, cloudShape(filaments)) * smoothstep(.09, .41, height);
    vec3 light = mix(vec3(.27, .40, .53), vec3(.82, .65, .49), pow(max(facing, 0.0), 4.0));
    color = mix(color, light * mix(.15, 1.0, daylight), veil * (.48 - cloudiness * .22));
    if (weatherDetail > 1.0) {
      float layer = smoothstep(mix(.74, .4, cloudiness), .80, cloudShape(p * 2.8 + drift * .7 - 9.0));
      color = mix(color, mix(vec3(.10, .16, .22), light, daylight), layer * smoothstep(.16, .42, height) * .38);
    }
    return color;
  }

  float lightning(vec3 ray) {
    float side = ray.x * lightningHeading.y - ray.z * lightningHeading.x;
    float forward = dot(ray.xz, lightningHeading);
    float high = ray.y;
    float path = (noise(vec2(high * 67.0, 6.2)) - 0.5) * 0.043 + sin(high * 37.0) * 0.011;
    float end = smoothstep(0.015, 0.08, high) * (1.0 - smoothstep(0.36, 0.48, high));
    float antialias = fwidth(side) * 1.3;
    float core = 1.0 - smoothstep(0.001, max(0.002, antialias), abs(side - path));
    float branch = abs(side - path - (0.27 - high) * 0.28);
    float fork = (1.0 - smoothstep(0.0006, max(0.002, antialias), branch)) *
      smoothstep(0.1, 0.16, high) * (1.0 - smoothstep(0.25, 0.27, high));
    float structure = core + fork * .37;
    if (weatherDetail > 0.0) {
      float glow = exp(-abs(side - path) * 188.0);
      float path2 = path + (high - .34) * .21 + (noise(vec2(high * 111.0, 19.0)) - .5) * .013;
      float offshoot = (1.0 - smoothstep(.0007, max(.0023, antialias), abs(side - path2))) *
        smoothstep(.16, .19, high) * (1.0 - smoothstep(.31, .34, high));
      structure += glow * .25 + offshoot * .44;
    }
    return structure * end * smoothstep(0.65, 0.8, forward);
  }

  float stars(vec2 point, float threshold) {
    float value = hash(floor(point));
    vec2 offset = vec2(hash(floor(point) + 17.5), hash(floor(point) - 41.0)) * 0.5 + 0.25;
    float radius = length(fract(point) - offset);
    return smoothstep(threshold, 1.0, value) * (1.0 - smoothstep(0.012, 0.19, radius));
  }

  ${skyEvents}

  vec3 skyColor(vec3 ray) {
    float height = max(ray.y, 0.0);
    vec3 color = skyRadiance(ray);
    float facing = dot(ray, sunDirection);
    float sunDisk = smoothstep(0.99956, 0.99970, facing) * smoothstep(-0.04, 0.04, sunDirection.y);
    float openSky = max(skyPriority * 0.91, 1.0 - smoothstep(0.3, 0.88, cloudiness));
    float sulfur = skyEffect == ${skyPresets.sulfurSky.code} ? skyStrength : 0.0;
    color += mix(vec3(5.8, 4.15, 2.52), vec3(6.3, 2.5, 0.65), sulfur) * sunDisk * openSky * (1.0 - solarVeil);
    if (solarVeil > .01 && facing > .993) {
      float radius = sqrt(max(0.0, 2.0 * (1.0 - facing)));
      float rim = exp(-abs(radius - .026) * 150.0);
      float scattering = exp(-radius * 31.0);
      float disk = 1.0 - smoothstep(.023, .026, radius);
      float edge = 1.0 - smoothstep(.075, .118, radius);
      vec3 corona = vec3(1.08, 1.31, 1.19) * (rim * 2.0 + scattering * .34) * (1.0 - disk) * edge;
      color = mix(color, color * (1.0 - .94 * disk) + corona, openSky * solarVeil);
    }
    if (daylight < 0.99) color += moonLight(ray, openSky);

    vec2 point = ray.xz / (1.0 + abs(ray.y));
    if (starLight > 0.01) {
      float bright = stars(point * 164.0, 0.984);
      float dim = stars(point * 319.0 + 43.7, 0.953) * 0.36;
      float starCoverage = 1.0 - smoothstep(.25, .9, length(fwidth(point)) * 497.0);
      float farStars = weatherDetail > 1.0 ? stars(point * 497.0 - 23.9, .977) * .28 * starCoverage : 0.0;
      color += vec3(1.0, 1.05, 1.21) * (bright + dim + farStars) * starLight * smoothstep(0.018, 0.25, height);
    }
    if (skyStrength > 0.01) color += localSkyEvent(ray, point) * skyStrength * smoothstep(0.015, 0.12, height);

    if (ray.y > 0.015) {
      if (weatherDetail > 0.0) color = highClouds(color, ray, facing);
      vec2 p = ray.xz * 1.8 / (height + 0.09) + skyOrigin * 0.022 - cloudDrift + vec2(2.5, 5.7);
      float density = cloudShape(p);
      float threshold = mix(0.76, 0.25, cloudiness);
      float cloud = smoothstep(threshold, threshold + 0.19, density) * smoothstep(0.015, 0.17, height);
      if (cloud > 0.01) {
        float lighting = detailed ? clamp(0.6 + (density - cloudShape(p + sunDirection.xz * 0.24)) * 3.8, 0.0, 1.0) : 0.7;
        if (weatherDetail > 0.0) {
          float largerShadow = cloudShape(p + sunDirection.xz * .63) - density;
          lighting = clamp(lighting - largerShadow * 1.7, 0.0, 1.0);
        }
        vec3 rim = mix(vec3(0.64, 0.76, 0.89), vec3(1.13, 0.88, 0.65), pow(max(facing, 0.0), 6.0));
        vec3 litCloud = mix(vec3(0.33, 0.43, 0.55), rim, lighting);
        vec3 darkCloud = vec3(0.038, 0.058, 0.085) * (0.7 + 0.3 * lighting);
        float soot = max(ash, sulfur * .65);
        litCloud = mix(litCloud, mix(vec3(.18, .058, .04), vec3(.46, .21, .054), lighting), soot);
        darkCloud = mix(darkCloud, vec3(.057, .018, .015) * lighting, soot);
        litCloud *= mix(1.0, 0.42, cloudiness * cloudiness);
        vec3 flash = vec3(0.21, 0.28, 0.40) * stormFlash;
        color = mix(color, mix(darkCloud, litCloud, daylight) + flash, cloud * (0.94 - skyPriority * 0.71));
      }
    }
    if (stormFlash > 0.04) color += mix(vec3(0.76, 0.91, 1.22), vec3(1.17, 0.69, 0.30), embers) * lightning(ray) * stormFlash * 2.5;
    return color;
  }

  vec3 skyWithMist(vec3 ray) {
    return mix(skyColor(skyRay(ray)), skyMistTint(ray), skyMistCoverage(ray));
  }

  void main() {
    vec3 ray = normalize(vDirection);
    if (isUnderwater) {
      float travel = eyeWaterDepth / max(ray.y, 0.001);
      float index = waterLens(eyeWaterDepth);
      float visibility = waterSkyExposure * airWindow(ray.y, index) * (1.0 - smoothstep(10.0, 22.0, travel));
      vec4 haze = linearToOutputTexel(vec4(underwaterHaze, 1.0));
      if (visibility <= 0.0) {
        gl_FragColor = haze;
        return;
      }
      vec3 airRay = refract(ray, vec3(0.0, -1.0, 0.0), index);
      gl_FragColor = vec4(skyWithMist(airRay) * vec3(0.61, 0.83, 0.94), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor = mix(haze, gl_FragColor, visibility);
      return;
    }
    vec3 sky = compositeVolumeFog(skyWithMist(ray), cameraPosition, ray * 145.0);
    gl_FragColor = vec4(sky, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export function makeSky(atmosphere: Atmosphere, water: UnderwaterView, groundMist: GroundMist) {
  const material = new ShaderMaterial({
    name: 'Würfelwild atmosphere',
    vertexShader: `
      varying vec3 vDirection;
      void main() {
        vDirection = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position.z = gl_Position.w;
      }
    `,
    fragmentShader: skyFragment, side: BackSide, depthWrite: false, depthTest: false,
    uniforms: { ...atmosphere, ...groundMist.uniforms, detailed: { value: true }, isUnderwater: water.active, eyeWaterDepth: water.depth,
      underwaterHaze: { value: water.haze }, waterSkyExposure: water.skyOpen },
  })
  const sky = new Mesh(new SphereGeometry(145, 24, 16), material)
  sky.frustumCulled = false
  sky.renderOrder = -100
  return sky
}
