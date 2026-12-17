import { BackSide, Color, Mesh, ShaderMaterial, SphereGeometry, Vector2, Vector3 } from 'three'
import { refractionWindowGlsl } from 'slop3.js/webgl/refraction-window'
import { solarEclipseGlsl } from 'slop3.js/webgl/solar-eclipse'
import { solarDiscGlsl } from 'slop3.js/webgl/solar-disc'
import { skyNoiseGlsl } from 'slop3.js/webgl/sky-noise'
import { starfieldGlsl } from 'slop3.js/webgl/starfield'
import { lightningGlsl } from 'slop3.js/webgl/lightning'
import type { UnderwaterView } from './underwater'
import { skyEvents } from './sky-events'
import { skyPresets } from '../world/night-sky'
import { volumetricGroundMistShader } from './ground-mist'
import type { GroundMist } from './ground-mist'
import { solarHorizonShader } from './solar-horizon'
import { sunShaftsShader } from './sun-shafts-shader'
import { standaloneVolumeSun } from 'slop3.js/webgl/volume-fog'
import type { CloudSunlight } from './volumetric-clouds'
import { weatherSkyShader } from './weather-sky'

export function makeAtmosphere() {
  return {
    solarVeil: { value: 0 },
    topColor: { value: new Color() },
    horizon: { value: new Color() },
    sunDirection: { value: new Vector3() },
    worldSunDirection: { value: new Vector3() },
    seaHorizon: { value: 0 },
    solarWarmth: { value: 0 },
    solarCloudLight: { value: 0 },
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
    rainbow: { value: 0 },
    sheetLightning: { value: 0 },
    halo: { value: 0 },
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
  ${solarHorizonShader}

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
    float twilight = lowSun(sunDirection.y) * smoothstep(-.14, -.022, sunDirection.y);
    if (twilight > .001) air += vec3(.46, .145, .035) * exp(-height * 3.7) * pow(facing, 4.2) * twilight * light;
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
    float haze = skyMistCoverage(ray);
    vec3 air = mix(skyRadiance(skyRay(ray)), skyMistTint(ray), haze);
    return mix(air, air * vec3(.77, .86, .94), distantSeaMask(ray.y) * (1.0 - haze * .55));
  }
`

const skyFragment = `
  ${skyLight}
  ${sunShaftsShader}
  ${refractionWindowGlsl}
  ${volumetricGroundMistShader}
  ${standaloneVolumeSun}
  uniform bool isUnderwater;
  uniform float eyeWaterDepth;
  uniform float waterSkyExposure;
  uniform vec3 underwaterHaze;
  uniform vec2 lightningHeading;
  uniform float starLight;
  uniform float ash;
  uniform float embers;
  uniform float clock;
  varying vec3 vDirection;

  ${skyNoiseGlsl}
  ${solarDiscGlsl}
  ${solarEclipseGlsl}
  ${starfieldGlsl}
  ${lightningGlsl}
  ${skyEvents}
  ${weatherSkyShader}

  vec3 skyColor(vec3 ray) {
    float height = max(ray.y, 0.0);
    vec3 color = skyRadiance(ray);
    float facing = dot(ray, sunDirection);
    float openSky = max(skyPriority * 0.91, 1.0 - smoothstep(0.3, 0.88, cloudiness));
    color = s3SolarEclipse(color, facing, solarVeil, openSky);
    if (daylight < 0.99) color += moonLight(ray, openSky);

    vec2 point = ray.xz / (1.0 + abs(ray.y));
    if (starLight > 0.01) color += s3Starfield(point, height, starLight, weatherDetail);
    if (skyStrength > 0.01) color += localSkyEvent(ray, point) * skyStrength * smoothstep(0.015, 0.12, height);

    color += weatherLight(ray);
    float bolt = stormFlash * (1.0 - sheetLightning);
    if (bolt > 0.04) color += mix(vec3(0.76, 0.91, 1.22), vec3(1.17, 0.69, 0.30), embers) * s3Bolt(ray, lightningHeading, weatherDetail) * bolt * 2.5;
    return color;
  }

  vec3 skyWithMist(vec3 ray) {
    vec3 rotatedRay = skyRay(ray);
    float antialias = max(.0006, length(fwidth(ray)) * .53);
    float sea = distantSeaMask(ray.y);
    if (sea >= .999) return fogSkyBackdrop(ray);
    vec3 sky = mix(skyColor(rotatedRay), skyMistTint(ray), skyMistCoverage(ray));
    float separation = length(rotatedRay - sunDirection);
    float warmth = lowSun(sunDirection.y);
    float sulfur = skyEffect == ${skyPresets.sulfurSky.code} ? skyStrength : 0.0;
    float translucence = (1.0 - .8 * mistAmount()) * (1.0 - .87 * smoothstep(.62, .98, cloudiness));
    vec3 sun = s3SolarDisc(separation, sunDiskRadius, antialias, warmth, sulfur, translucence);
    sky += sun * (1.0 - solarVeil) + sunShafts(ray);
    return sea > .001 ? mix(sky, fogSkyBackdrop(ray), sea) : sky;
  }

  void main() {
    vec3 ray = normalize(vDirection);
    if (isUnderwater) {
      float index = s3WaterIndex(eyeWaterDepth);
      float visibility = s3SkyWindow(ray.y, eyeWaterDepth, index, waterSkyExposure);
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

/** Opaque queue slot after terrain, props and avatars; transparent passes still follow. */
const SKY_RENDER_ORDER = 100

export function makeSky(atmosphere: Atmosphere, water: UnderwaterView, groundMist: GroundMist, clouds: CloudSunlight) {
  const material = new ShaderMaterial({
    name: 'Browsercraft atmosphere',
    vertexShader: `
      varying vec3 vDirection;
      void main() {
        vDirection = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position.z = gl_Position.w;
      }
    `,
    fragmentShader: skyFragment, side: BackSide, depthWrite: false,
    uniforms: { ...atmosphere, ...groundMist.uniforms, ...clouds, isUnderwater: water.active, eyeWaterDepth: water.depth,
      underwaterHaze: { value: water.haze }, waterSkyExposure: water.skyOpen },
  })
  const sky = new Mesh(new SphereGeometry(145, 24, 16), material)
  sky.frustumCulled = false
  // Drawn after all opaque geometry at the far plane, the sky shades only pixels nothing else covers.
  sky.renderOrder = SKY_RENDER_ORDER
  return sky
}
