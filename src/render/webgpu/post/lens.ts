import type { Node, TextureNode } from 'three/webgpu'
import { float, mx_noise_float, uv, vec2, vec3, mix, wgslFn } from 'three/tsl'
import { lensDropsWgsl } from 'slop3.js/webgpu/lens-drops'
import { lensFrostWgsl } from 'slop3.js/webgpu/lens-frost'
import { lensRippleWgsl } from 'slop3.js/webgpu/refraction-window'
import { depthOfFieldWgsl } from 'slop3.js/webgpu/depth-of-field'
import { heatHazeWgsl } from 'slop3.js/webgpu/heat-haze'
import { motionBlurWgsl } from 'slop3.js/webgpu/motion-blur'
import type { ResolvedEffects } from '../../graphics-effects'

type UV = Node<'vec2'>
type Scalar = Node<'float'>
const drops = wgslFn<Node[]>(lensDropsWgsl)
const frost = wgslFn<Node[]>(lensFrostWgsl)
const ripple = wgslFn<Node[]>(lensRippleWgsl)

/** Combine two droplet sizes with the game's noise samples and underwater view. */
export function wetLens(image: TextureNode, aspect: number, time: Scalar, weather: Node<'vec3'>) {
  const grid = uv().mul(vec2(aspect, 1))
  const large = vec3(drops(grid.mul(5), time.mul(.22), weather.x))
  const small = vec3(drops(grid.add(.37).mul(11), time.mul(.35), weather.x))
  const wet = large.z.greaterThan(small.z).select(large, small)
  const noise = (p: UV) => mx_noise_float(p).mul(.5).add(.5)
  const crystals = vec2(noise(uv().mul(70)), noise(uv().mul(160).add(4.2)))
  const jitter = vec2(noise(uv().mul(120)), noise(uv().mul(120).add(7.7)))
  const ice = vec3(frost(uv(), float(aspect), weather.y, noise(uv().mul(9)), crystals, jitter))
  const at = uv().add(vec2(ripple(uv(), time, weather.z))).add(wet.xy.mul(.09)).add(ice.xy)
  return mix(image.sample(at).rgb.add(wet.z.mul(.04)), vec3(.86, .93, 1), ice.z.mul(.75))
}

/** Reproject the world with the previous camera for motion blur and gather defocus in diopters. */
export function optics(fx: ResolvedEffects) {
  return wgslFn<Node[]>(`
    fn lensOptics(scene: texture_2d<f32>, linearSampler: sampler, z: texture_depth_2d, at: vec2f,
      range: vec2f, reprojection: mat4x4f, shutter: f32, clock: f32) -> vec3f {
      let size = vec2f(textureDimensions(scene));
      let d = textureLoad(z, vec2i(at * size), 0);
      var p = at;
      ${fx.heatHaze !== 'off' ? heatHazeWgsl('inline') : ''}
      var color = textureSampleLevel(scene, linearSampler, p, 0.0).rgb;
      ${fx.motionBlur !== 'off' ? motionBlurWgsl('inline') : ''}
      ${fx.depthOfField !== 'off' ? depthOfFieldWgsl(fx.depthOfField, 'inline') : ''}
      return color;
    }`)
}
