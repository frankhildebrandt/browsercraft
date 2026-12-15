import { pointLightsWgsl } from 'slop3.js/webgpu/point-lights'
import { lightVolumeWgsl } from 'slop3.js/webgpu/light-volume'
import { shadowFilterWgsl } from 'slop3.js/webgpu/shadow-filter'

/** Share the game's light constants while keeping the native shader independent of the scene library. */
export function lighting(torchReach: number, outdoorGain: number, daylightDimming: number) {
  return /* wgsl */ `
  ${pointLightsWgsl()}
  ${lightVolumeWgsl}
  ${shadowFilterWgsl}
  fn lampDimming(exposure: f32) -> f32 {
    return 1. - smoothstep(.3, .9, exposure) * frame.torch.w * ${daylightDimming};
  }

  fn emissionGain(exposure: f32) -> f32 {
    return mix(1., lampDimming(exposure), .55) * 1.1;
  }

  fn localLight(world: vec3f, geom: vec3f, mapped: vec3f, exposure: f32) -> vec3f {
    let count = i32(frame.lamps.x);
    let direct = pointLights(world, mapped, count, frame.lamps.z);
    var light = direct.rgb;
    let position = world + geom * .5;
    let power = proximityGlow(position, count * 2, i32(frame.lamps.y), f32(${torchReach ** 2}));
    var indirect = frame.torch.rgb * power;
    let outdoors = frame.fieldSize.w > 0.;
    if (frame.fieldOrigin.w > 0. && (exposure < .3 || outdoors)) {
      let cell = position - frame.fieldOrigin.xyz;
      let size = frame.fieldSize.xyz;
      let sample = volumeLight(cell, size, exposure, direct.a, select(0., ${outdoorGain}, outdoors),
        frame.lamps.w, 6., lightField, linearSampler);
      light *= sample.a;
      indirect += sample.rgb;
    }
    return light + indirect * lampDimming(exposure) / ${Math.PI};
  }
`
}
