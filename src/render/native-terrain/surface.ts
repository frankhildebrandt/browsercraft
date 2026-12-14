import { horizonHazeWgsl } from 'slop3.js/webgpu/horizon-haze'
import { probeGlossWgsl } from 'slop3.js/webgpu/probe-gloss'
import { tangentNormalWgsl } from 'slop3.js/webgpu/tangent-normal'

/**
 * Specialize each surface once. Keep all implicit atlas samples before groundColor can discard
 * fragments at the LOD boundary. Moving emission after that discard left black patches on Metal.
 */
export const surfaceShader = /* wgsl */ `
override normalMap: bool = true;
override extended: bool = true;

${tangentNormalWgsl}
${horizonHazeWgsl}
${probeGlossWgsl}
fn airColor(s: Surface, color: vec3f) -> vec4f {
  let submerged = frame.weather.w > 0.;
  let transmission = aerialTransmission(frame.eye.xyz, s.world, frame.fog.xy, frame.fog.zw, frame.weather.x,
    frame.weather.y, frame.weather.z, submerged);
  let outside = max(smoothstep(.06, .72, frame.haze.w), smoothstep(.025, .38, s.exposure));
  let amount = (1. - transmission) * select(outside, 1., submerged);
  var tint = frame.waterHaze.xyz;
  if (!submerged && amount > 0.) {
    let ray = normalize(s.world - frame.eye.xyz);
    tint = horizonHaze(ray.y, frame.horizon.xyz, frame.sky.xyz, frame.mist.xyz, frame.mist.w,
      frame.haze.x, frame.haze.y, frame.haze.z);
  }
  let lit = vec4f(select(color, mix(color, tint, amount), amount > 0.), 1.);
  return travelMist(lit, frame.eye.xyz, s.world, s.clip.xy, floorMap, pattern, repeatSampler,
    frame.mistArea.xy, frame.mistArea.zw, frame.mistColor.xyz, frame.mistColor.w, frame.mistSteps.x,
    frame.mistSteps.y, frame.mistSteps.z, frame.volumeSun.xyz, frame.volumeColor.xyz, frame.volumeSun.w,
    shadowMap, frame.shadow, frame.rays.w);
}

@fragment fn fragmentMain(s: Surface) -> @location(0) vec4f {
  let grain = fract(52.9829189 * fract(dot(floor(s.clip.xy), vec2f(.06711056,.00583715))));
  if (grain >= frame.eye.w) { discard; }
  let geom = normalize(s.normalWorld);
  var coords = s.uv;
  if (normalMap && extended) {
    coords = blockRelief(s.uv, s.world - frame.eye.xyz, geom, frame.effects.z, normals, atlasSampler);
  }
  let paint = textureSample(paintAtlas, atlasSampler, coords);
  if (paint.a <= .5) { discard; }
  let coat = weatherCoat(s.world, geom, s.uv, s.exposure, frame.sky.w, frame.coating.z,
    frame.coating.w, frame.mistSteps.w, frame.coating.xy, roof);
  var packed = vec4f(0.);
  if (normalMap) { packed = textureSample(normals, atlasSampler, coords); }
  var micro = vec4f(0.);
  if (extended) { micro = surfaceGrain(coords, frame.effects.y, packed.b, detail, detailSampler); }
  var n = geom;
  if (normalMap) {
    n = tangentNormal(s.view, s.normalView, s.uv, packed.xy * 2. - 1. + micro.yz, frame.view, s.normalWorld, coat.x * .8);
  }
  let ambient = mix(vec3f(.08,.11,.19), vec3f(.31,.35,.41), frame.sun.w);
  let sunlight = frame.sunColor.rgb * frame.sunColor.w / 3.141592653589793;
  var visibility = 1.;
  if (extended) {
    let far = terrainVisibility(s.world, frame.sun.xyz, frame.rays.x, frame.rays.y, frame.rayArea.xy,
      frame.rayArea.zw, frame.rays.z, heights, linearSampler);
    visibility = mix(1., far, smoothstep(.3,.4,s.exposure));
  }
  let direct = max(dot(n, frame.sun.xyz), 0.)
    * shadowVisibility(s.projected, frame.shade.x, frame.shade.y, frame.shade.zw, shadowMap, shadowSampler) * visibility;
  let light = (ambient + sunlight * direct) * s.exposure + .045;
  let fireflies = swarmGlow(s.world, geom, frame.eye.xyz, frame.fireflies.xy, frame.fireflies.z, frame.fireflies.w, floorMap);
  let dry = 1. + micro.x - coat.y * .32 - coat.z * .14;
  let emission = textureSample(emissive, glowSampler, coords).rgb * emissionGain(s.exposure)
    * blockGlow(s.uv, frame.sky.w, frame.underwater.w);
  let base = groundColor(paint.rgb, s.uv, s.world, s.exposure, s.clip.xy, frame.waterHaze.w, palette,
    frame.ground.xyz, frame.ground.w, frame.island.xy, frame.island.zw, frame.effects.x,
    blocks, heights, albedo, edges, linearSampler);
  let diffuse = mix(base * dry, vec3f(.76,.84,.9), coat.x);
  let color = diffuse * (light + localLight(s.world, geom, n, s.exposure) + fireflies) + emission;
  let eye = normalize(frame.eye.xyz - s.world);
  let grazing = pow(1. - saturate(dot(eye,geom)), 3.5);
  let gloss = coat.z * (grazing * .58 + .12) + coat.y * grazing * .075;
  var wet = mix(color, frame.horizon.xyz, gloss) + vec3f(.19,.25,.30) * coat.w;
  if (normalMap && extended && frame.volumeColor.w > 0.) {
    let roughness = mix(mix(micro.w, .21, coat.y * .56 + coat.z * .34), .96, coat.x);
    wet += probeGloss(eye, n, roughness, s.exposure, probe, linearSampler, 1., 3., -1.);
  }
  let lit = underwaterLight(wet, s.world, geom.y, frame.underwater.x, frame.underwater.y,
    frame.underwater.z, frame.sun.xyz, frame.sky.w);
  return airColor(s, max(lit * s.color, vec3f(0.)));
}
`
