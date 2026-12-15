import { skyVeilsGlsl } from 'slop3.js/webgl/sky-veils'
import { auroraGlsl } from 'slop3.js/webgl/aurora'
import { meteorsGlsl } from 'slop3.js/webgl/meteors'
import { moonGlsl } from 'slop3.js/webgl/moon'
import { skyPresets } from '../world/night-sky'

/** Evaluate rare local sky effects in the same pass as the atmosphere. */
export const skyEvents = `
  uniform int skyEffect;
  uniform float skyStrength;
  uniform float skyPriority;
  uniform vec2 skyHeading;
  uniform float skyVariant;
  uniform float moonPhase;

  ${auroraGlsl}
  ${meteorsGlsl}
  ${moonGlsl}

  float meteor(vec2 point, float lane) {
    return s3Meteor(point, lane, skyHeading, clock, skyVariant);
  }

  ${skyVeilsGlsl}

  vec3 localSkyEvent(vec3 ray, vec2 point) {
    float forward = dot(ray.xz, skyHeading);
    float side = dot(ray.xz, vec2(-skyHeading.y, skyHeading.x));
    if (skyEffect == ${skyPresets.graveSky.code}) {
      return s3SpectralVeil(ray, side, forward, clock, skyVariant, weatherDetail);
    }
    if (skyEffect == ${skyPresets.sunDogs.code}) {
      float facing = dot(ray, sunDirection);
      if (facing < .87) return vec3(0.0);
      float angle = acos(clamp(facing, 0.0, 1.0));
      float halo = exp(-abs(angle - .383) * 76.0);
      float sunDog = exp(-pow((ray.y - sunDirection.y) * 42.0, 2.0)) * exp(-abs(angle - .383) * 32.0);
      return (vec3(.29, .51, .72) * halo + vec3(1.06, .65, .24) * sunDog) * smoothstep(.04, .38, sunDirection.y);
    }
    if (skyEffect == ${skyPresets.pearlSky.code}) {
      return s3PearlVeil(ray, side, forward, clock, skyVariant, weatherDetail);
    }
    if (skyEffect == ${skyPresets.sporeSky.code}) {
      return s3SporeVeil(ray, s3VeilStars(point, skyVariant), side, forward, clock, skyVariant, weatherDetail);
    }
    if (skyEffect == ${skyPresets.sulfurSky.code} || skyEffect == ${skyPresets.emberNight.code}) {
      return s3ThermalVeil(ray, side, forward, clock, skyVariant, weatherDetail, float(skyEffect == ${skyPresets.emberNight.code}));
    }
    if (skyEffect == ${skyPresets.aurora.code} || skyEffect == ${skyPresets.violetAurora.code}) {
      float violet = float(skyEffect == ${skyPresets.violetAurora.code});
      return s3Aurora(ray, skyHeading, violet, clock, skyVariant, weatherDetail);
    }
    if (skyEffect == ${skyPresets.galaxy.code}) {
      float arm = exp(-pow(abs(ray.y * 0.49 - side * 0.86) * 7.2, 1.7));
      float dust = s3CloudShape(point * 18.0 + skyVariant * 80.0, weatherDetail);
      float lanes = mix(0.31, 1.1, smoothstep(0.28, 0.76, dust));
      float sparkle = s3Star(point * 273.0 + skyVariant * 164.0, 0.88);
      return vec3(0.12, 0.086, 0.22) * arm * lanes + vec3(0.74, 0.77, 1.15) * sparkle * arm;
    }
    if (skyEffect == ${skyPresets.meteors.code}) {
      return vec3(1.35, 1.51, 1.75) * (meteor(point, 0.0) + meteor(point, 1.0) + meteor(point, 2.0));
    }
    if (skyEffect == ${skyPresets.nightClouds.code}) {
      return s3LuminousVeil(ray, side, forward, clock, skyVariant, weatherDetail);
    }
    return vec3(0.0);
  }

  vec3 moonLight(vec3 ray, float openSky) {
    vec3 moon = normalize(-sunDirection + vec3(skyHeading.x * 0.18, 0.0, skyHeading.y * 0.12));
    float halo = skyEffect == ${skyPresets.moonHalo.code} ? skyStrength : 0.0;
    float copper = skyEffect == ${skyPresets.copperMoon.code} ? skyStrength : 0.0;
    return s3Moon(ray, moon, moonPhase, halo, copper, 1.0 - daylight, weatherDetail) * openSky;
  }
`
