import { skyPresets } from '../world/night-sky'

/** Evaluate rare local sky effects in the same pass as the atmosphere. */
export const skyEvents = `
  uniform int skyEffect;
  uniform float skyStrength;
  uniform float skyPriority;
  uniform vec2 skyHeading;
  uniform float skyVariant;
  uniform float moonPhase;

  vec3 auroraRibbon(float bearing, float height, float layer, float violet) {
    float wave = 5.0 + skyVariant * 4.0;
    float fold = sin(bearing * wave + clock * 0.19 + layer) + 0.31 * sin(bearing * 16.8 - clock * 0.36);
    float bottom = 0.14 + layer * 0.073 + fold * 0.038 + sin(bearing * 2.0) * 0.049;
    float h = height - bottom;
    float veil = smoothstep(-0.017, 0.022, h) * exp(-max(0.0, h) * 7.6);
    float pleats = noise(vec2(bearing * 103.0 + sin(h * 10.0 + layer), clock * 0.14 + layer));
    if (weatherDetail > 0.0) {
      float fibers = noise(vec2(bearing * 263.0 + fold * 4.0 + h * 6.0, clock * .19 + layer * 2.0));
      pleats *= .68 + fibers * .64;
    }
    float arc = 1.0 - smoothstep(0.56, 1.23, abs(bearing + layer * 0.16));
    vec3 base = mix(vec3(0.04, 0.78, 0.38), vec3(0.21, 0.26, 0.92), violet);
    vec3 edge = mix(vec3(0.27, 0.11, 0.63), vec3(0.82, 0.14, 0.49), violet);
    return mix(base, edge, smoothstep(0.025, 0.19, h)) * veil * arc * (0.09 + pleats * pleats * 0.58);
  }

  float meteor(vec2 point, float lane) {
    float tick = clock * (0.22 + lane * 0.027) + lane * 0.37 + skyVariant;
    float age = fract(tick), slot = floor(tick);
    vec2 seed = vec2(slot, lane * 13.17 + skyVariant * 51.1);
    vec2 origin = (vec2(hash(seed), hash(seed + vec2(31.2, 67.4))) - 0.5) * 1.38;
    vec2 travel = normalize(vec2(-skyHeading.y + lane * 0.29, skyHeading.x - 0.48));
    vec2 delta = point - origin - travel * age * 0.8;
    float along = dot(delta, travel);
    float across = abs(dot(delta, vec2(-travel.y, travel.x)));
    float wake = smoothstep(-0.12, -0.012, along) * (1.0 - smoothstep(0.0, 0.009, along));
    float core = exp(-across * 820.0) * wake;
    float glow = exp(-across * 240.0) * wake * 0.16;
    return (core + glow) * smoothstep(0.01, 0.055, age) * (1.0 - smoothstep(0.13, 0.42, age));
  }

  vec3 localSkyEvent(vec3 ray, vec2 point) {
    float forward = dot(ray.xz, skyHeading);
    float side = dot(ray.xz, vec2(-skyHeading.y, skyHeading.x));
    if (skyEffect == ${skyPresets.graveSky.code}) {
      float height = ray.y;
      vec2 bands = vec2(side * 4.1 - forward * 1.42 + clock * .026, height * 15.8 + skyVariant * 11.0);
      float braid = cloudShape(bands + vec2(0.0, 1.2 * sin(side * 6.2 - clock * .055)));
      float rim = .22 + sin(side * 2.9 + forward + skyVariant * 5.0) * .098;
      float veil = smoothstep(.34, .70, braid) * exp(-abs(height - rim) * 8.9);
      vec3 spectral = mix(vec3(.16, .10, .35), vec3(.12, .46, .29), smoothstep(.16, .34, height + braid * .14));
      return spectral * veil * 1.24;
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
      vec2 p = vec2(side * 4.0 + forward * .91, ray.y * 12.3) + vec2(clock * .016, skyVariant * 7.0);
      float tendrils = cloudShape(p + vec2(0.0, sin(side * 6.4 + forward) * .94));
      float arc = exp(-pow((ray.y - .32 + forward * .13) * 4.8, 2.0));
      float rainbow = .5 + .5 * sin(tendrils * 17.0 + side * 5.0);
      vec3 pearl = mix(vec3(1.11, .37, .60), vec3(.29, .85, 1.0), rainbow);
      return pearl * arc * smoothstep(.48, .70, tendrils) * (.17 + .36 * smoothstep(.66, .92, tendrils));
    }
    if (skyEffect == ${skyPresets.sporeSky.code}) {
      vec2 p = vec2(side * 3.4 + forward, ray.y * 7.3 + skyVariant * 13.0);
      float curls = cloudShape(p + vec2(sin(ray.y * 9.0 + clock * .025) * .49, clock * .008));
      float arc = exp(-pow((ray.y - .28 + side * .19) * 3.9, 2.0));
      vec3 gas = mix(vec3(.27, .12, .63), vec3(.22, .67, .77), smoothstep(.42, .77, curls));
      float globules = stars(point * 114.0 + skyVariant * 43.0, .83);
      return arc * smoothstep(.29, .76, curls) * (gas * .65 + vec3(.71, .77, 1.02) * globules * .44);
    }
    if (skyEffect == ${skyPresets.sulfurSky.code} || skyEffect == ${skyPresets.emberNight.code}) {
      float night = float(skyEffect == ${skyPresets.emberNight.code});
      vec2 stream = vec2(side * 4.7 + forward * 1.4 + clock * .046, ray.y * 16.0 - clock * .012 + skyVariant * 20.0);
      float folds = cloudShape(stream + vec2(0.0, 1.3 * sin(side * 7.4 + clock * .07)));
      float middle = 0.18 + sin(side * 4.0 + skyVariant * 9.0) * .047 + forward * .053;
      float ramp = exp(-abs(ray.y - middle) * 10.5);
      float plume = smoothstep(.39, .75, folds) * ramp;
      vec3 base = mix(vec3(.65, .20, .037), vec3(.41, .075, .022), night);
      vec3 edges = mix(vec3(.55, .69, .14), vec3(.32, .47, .073), night);
      float edge = smoothstep(.12, .24, ray.y + (folds - .5) * .20);
      return mix(base, edges, edge) * (plume * (0.88 + night * .49) + .17 * ramp);
    }
    if (skyEffect == ${skyPresets.aurora.code} || skyEffect == ${skyPresets.violetAurora.code}) {
      float bearing = atan(side, max(0.001, forward));
      float violet = float(skyEffect == ${skyPresets.violetAurora.code});
      vec3 arcs = auroraRibbon(bearing, ray.y, 0.0, violet) + auroraRibbon(bearing, ray.y, 1.8, violet) * 0.54;
      if (weatherDetail > 1.0) arcs += auroraRibbon(bearing + .10, ray.y, 2.8, 1.0 - violet * .6) * .29;
      return arcs * smoothstep(0.035, 0.53, forward);
    }
    if (skyEffect == ${skyPresets.galaxy.code}) {
      float arm = exp(-pow(abs(ray.y * 0.49 - side * 0.86) * 7.2, 1.7));
      float dust = cloudShape(point * 18.0 + skyVariant * 80.0);
      float lanes = mix(0.31, 1.1, smoothstep(0.28, 0.76, dust));
      float sparkle = stars(point * 273.0 + skyVariant * 164.0, 0.88);
      return vec3(0.12, 0.086, 0.22) * arm * lanes + vec3(0.74, 0.77, 1.15) * sparkle * arm;
    }
    if (skyEffect == ${skyPresets.meteors.code}) {
      return vec3(1.35, 1.51, 1.75) * (meteor(point, 0.0) + meteor(point, 1.0) + meteor(point, 2.0));
    }
    if (skyEffect == ${skyPresets.nightClouds.code}) {
      float band = exp(-pow((ray.y - 0.27 - forward * 0.12) * 4.8, 2.0));
      vec2 waves = vec2(side * 4.2, ray.y * 26.0 + forward * 1.4) + vec2(clock * 0.012, skyVariant * 22.0);
      float filaments = cloudShape(waves + vec2(0.0, 1.3 * sin(side * 6.0 + clock * 0.035)));
      return vec3(0.06, 0.27, 0.49) * smoothstep(0.34, 0.73, filaments) * band;
    }
    return vec3(0.0);
  }

  vec3 moonLight(vec3 ray, float openSky) {
    vec3 moon = normalize(-sunDirection + vec3(skyHeading.x * 0.18, 0.0, skyHeading.y * 0.12));
    float facing = dot(ray, moon);
    float halo = skyEffect == ${skyPresets.moonHalo.code} ? skyStrength : 0.0;
    float copper = skyEffect == ${skyPresets.copperMoon.code} ? skyStrength : 0.0;
    if (facing < 0.88 || moon.y <= 0.0) return vec3(0.0);
    vec3 light = vec3(0.0);
    if (halo > 0.01) {
      float radius = acos(clamp(facing, 0.0, 1.0));
      float ring = exp(-abs(radius - 0.292) * 90.0);
      float outer = exp(-abs(radius - 0.323) * 27.0) * 0.28;
      light += (vec3(0.22, 0.43, 0.73) * (ring + outer) + vec3(0.25, 0.13, 0.085) * exp(-abs(radius - 0.278) * 118.0)) * halo;
    }
    float size = mix(0.027, 0.051, copper);
    if (facing > 0.998) {
      vec3 axis = abs(moon.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(0.0, 0.0, 1.0);
      vec3 right = normalize(cross(axis, moon));
      vec2 uv = vec2(dot(ray, right), dot(ray, cross(moon, right))) / size;
      float radius = length(uv);
      float disk = 1.0 - smoothstep(0.93, 1.0, radius);
      float phase = moonPhase * 6.2831853;
      vec3 sphere = vec3(uv, sqrt(max(0.0, 1.0 - radius * radius)));
      float lit = smoothstep(-0.045, 0.20, dot(sphere, vec3(sin(phase), 0.06, -cos(phase))));
      lit = mix(0.06 + lit * 0.94, 1.0, max(halo, copper));
      float relief = mix(0.48, 1.0, cloudShape(uv * 3.0 + 4.5));
      if (weatherDetail > 0.0) relief *= .85 + cloudShape(uv * 12.2 - 6.5) * .28;
      light += mix(vec3(0.82, 0.91, 1.14), vec3(1.46, 0.29, 0.075), copper) * disk * lit * relief;
    }
    light += copper * vec3(0.22, 0.035, 0.014) * pow(facing, 85.0);
    return light * smoothstep(0.015, 0.16, moon.y) * (1.0 - daylight) * openSky;
  }
`
