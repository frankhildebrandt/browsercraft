import type { Node } from 'three/webgpu'
import { reference, wgsl, wgslFn } from 'three/tsl'
import { auroraWgsl } from 'slop3.js/webgpu/aurora'
import { moonWgsl } from 'slop3.js/webgpu/moon'
import { skyNoiseWgsl, starfieldWgsl } from 'slop3.js/webgpu/starfield'
import { eclipseWgsl } from 'slop3.js/webgpu/solar-eclipse'
import { sunDogsWgsl } from 'slop3.js/webgpu/sun-dogs'
import { skyVeilsWgsl } from 'slop3.js/webgpu/sky-veils'
import { skyPresets as sky } from '../../world/night-sky'
import type { Atmosphere } from '../environment'

const patterns = wgsl(skyNoiseWgsl + starfieldWgsl + auroraWgsl + moonWgsl + eclipseWgsl + sunDogsWgsl + skyVeilsWgsl)

const specialSky = wgsl(`
  fn localSky(ray: vec3f, sun: vec3f, point: vec2f, heading: vec2f, kind: i32, time: f32, variant: f32, detail: f32) -> vec3f {
    let side = dot(ray.xz, vec2f(-heading.y, heading.x));
    if (kind == ${sky.aurora.code} || kind == ${sky.violetAurora.code}) {
      let violet = select(0., 1., kind == ${sky.violetAurora.code});
      return aurora(ray, heading, violet, time, variant, detail);
    }
    if (kind == ${sky.meteors.code}) {
      return vec3f(1.35, 1.51, 1.75) * (meteor(point, 0., heading, time, variant)
        + meteor(point, 1., heading, time, variant) + meteor(point, 2., heading, time, variant));
    }
    if (kind == ${sky.galaxy.code}) {
      return galaxy(ray, point, side, variant, detail);
    }
    if (kind == ${sky.sunDogs.code}) { return sunDogs(ray, sun, .383); }
    var band = -1;
    switch kind {
      case ${sky.graveSky.code}: { band = 0; }
      case ${sky.pearlSky.code}: { band = 1; }
      case ${sky.sporeSky.code}: { band = 2; }
      case ${sky.sulfurSky.code}: { band = 3; }
      case ${sky.emberNight.code}: { band = 4; }
      case ${sky.nightClouds.code}: { band = 5; }
      default: {}
    }
    if (band >= 0) { return skyVeil(ray, point, heading, band, time, variant, detail); }
    return vec3f(0.);
  }
`)

/** Keep the ordinary daytime path free of star, moon and aurora samples. */
const events = wgslFn<Node[]>(`
  fn skyEvents(base: vec3f, view: vec3f, light: vec3f, turn: vec2f, heading: vec2f, code: f32, strength: f32, variant: f32,
      priority: f32, phase: f32, stars: f32, time: f32, detail: f32, daylight: f32, cloud: f32, totality: f32) -> vec3f {
    let rotation = mat2x2f(turn, vec2f(-turn.y, turn.x));
    let ray = vec3f(rotation * view.xz, view.y).xzy;
    let sun = vec3f(rotation * light.xz, light.y).xzy;
    let kind = i32(code);
    let openSky = max(priority * .91, 1. - smoothstep(.3, .88, cloud));
    var color = base;
    if (totality > .01) { color = eclipse(color, ray, sun, openSky * totality); }
    if (daylight < .99) {
      let halo = select(0., strength, kind == ${sky.moonHalo.code});
      let copper = select(0., strength, kind == ${sky.copperMoon.code});
      color += lunarDisk(ray, sun, heading, phase * 6.2831853, halo, copper, detail) * (1. - daylight) * openSky;
    }
    let point = ray.xz / (1. + abs(ray.y));
    if (stars > .01) {
      let field = starField(point, detail);
      color += vec3f(1., 1.05, 1.21) * field * stars * smoothstep(.018, .25, ray.y);
    }
    if (strength > .01) {
      color += localSky(ray, sun, point, heading, kind, time, variant, detail) * strength * smoothstep(.015, .12, ray.y);
    }
    return color;
  }
`, [patterns, specialSky])

export function celestialSky(base: Node<'vec3'>, ray: Node<'vec3'>, sun: Node<'vec3'>, air: Atmosphere) {
  const scalar = (source: { value: number }) => reference('value', 'float', source)
  return events(base, ray, sun, reference('value', 'vec2', air.skyRotation), reference('value', 'vec2', air.skyHeading),
    scalar(air.skyEffect), scalar(air.skyStrength),
    scalar(air.skyVariant), scalar(air.skyPriority), scalar(air.moonPhase), scalar(air.starLight), scalar(air.clock),
    scalar(air.weatherDetail), scalar(air.daylight), scalar(air.cloudiness), scalar(air.solarVeil)) as Node<'vec3'>
}
