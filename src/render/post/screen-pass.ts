import { screenMaterial as material } from 'slop3.js/three/screen-pass'
import { screenNoiseGlsl } from 'slop3.js/webgl/contact-shadows'

export { ScreenPainter, hdrTarget, textureSlot } from 'slop3.js/three/screen-pass'

/**
 * Interleaved gradient noise per pixel, for jittering ray starts and sample rotations. `noiseFrame` shifts the
 * pattern every frame so temporal antialiasing averages the noise away; without it the pattern stays still.
 */
export const screenNoiseShader = /* glsl */ `
  ${screenNoiseGlsl}
  uniform float noiseFrame;
  float screenNoise(vec2 pixel) { return s3ScreenNoise(pixel, noiseFrame); }
`

/** Keep post passes identifiable in graphics captures. */
export function screenMaterial(name: string, fragment: string, uniforms: Parameters<typeof material>[2],
  options?: Parameters<typeof material>[3]) {
  return material(`Browsercraft ${name}`, fragment, uniforms, options)
}
