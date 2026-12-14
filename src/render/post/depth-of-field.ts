import { autofocusGlsl } from 'slop3.js/webgl/autofocus'
import { circleOfConfusionGlsl, depthOfFieldGlsl } from 'slop3.js/webgl/depth-of-field'
import type { Texture, WebGLRenderer, WebGLRenderTarget } from 'three'
import type { FrameView } from './frame-view'
import { viewDepthShader } from './frame-view'
import { ScreenPainter, screenMaterial, screenNoiseShader, textureSlot } from './screen-pass'
import { TemporalValue } from 'slop3.js/three/temporal-value'

export type FocusLevel = 'off' | 'subtle' | 'cinematic'

const SAMPLES = 32
/** Fewest gather samples per buffer pixel, however dense the buffer is. */
const MIN_SAMPLES = 12

/**
 * Gather samples per buffer pixel: with `density` buffer pixels per CSS pixel and axis, density² neighbors, each with
 * its own noise rotation, blend into what the eye resolves as one pixel, which then still sees about 32 samples.
 */
export function focusSamples(density: number) {
  return Math.max(MIN_SAMPLES, Math.round(SAMPLES / Math.max(1, density) ** 2))
}
/**
 * Largest blur radius in pixels at 1080 lines, the defocus in diopters (1/m) that reaches it, and how strongly the
 * foreground blurs relative to the background.
 */
const lenses = {
  subtle: { radius: 5, reach: 3, near: .2 },
  cinematic: { radius: 12, reach: 4, near: .5 },
} as const
/** Closer than this (meters) is the player's own hand and tool, which always stays sharp. */
const HAND_DISTANCE = .75
/** Focus distance (meters) for an open sky; far enough to count as infinity. */
const FAR_FOCUS = 400

/** Meter a square around the crosshair, excluding the player's own hand. */
const focusShader = /* glsl */ `
  ${viewDepthShader}
  ${autofocusGlsl}
  float measureTarget() {
    vec2 spread = vec2(0.06, 0.06 * resolution.x / resolution.y);
    return s3AutoFocus(tDepth, vec2(0.5), spread, vec2(cameraNear, cameraFar),
                       ${HAND_DISTANCE}, vec2(1.0, ${FAR_FOCUS}.0));
  }
`

const blurShader = /* glsl */ `
  ${viewDepthShader}
  ${screenNoiseShader}
  uniform sampler2D tColor;
  uniform sampler2D tFocus;
  uniform float maxRadius;
  uniform float lensReach;
  uniform float nearStrength;
  varying vec2 vUv;
  #define S3_FOCUS_LENS vec3(maxRadius, lensReach, nearStrength)
  ${circleOfConfusionGlsl}
  ${depthOfFieldGlsl}

  void main() {
    float focus = texture2D(tFocus, vec2(0.5)).r;
    gl_FragColor = s3DepthOfField(tColor, tDepth, vUv, resolution, vec2(cameraNear, cameraFar),
                                 focus, ${HAND_DISTANCE}, screenNoise(gl_FragCoord.xy));
  }
`

/** Depth of field with autofocus on the crosshair. */
export class DepthOfField {
  private readonly painter = new ScreenPainter()
  private readonly focus: TemporalValue
  private readonly uniforms
  private readonly material

  constructor(view: FrameView) {
    this.focus = new TemporalValue('Browsercraft autofocus', focusShader, view.uniforms, 3.5, 5)
    this.uniforms = {
      ...view.uniforms, tColor: textureSlot(), tFocus: textureSlot(),
      maxRadius: { value: 1 }, lensReach: { value: 1 }, nearStrength: { value: 1 },
    }
    this.material = screenMaterial('depth of field', blurShader, this.uniforms)
    this.material.defines = { S3_FOCUS_SAMPLES: SAMPLES }
  }

  /** Match the gather to the buffer's pixel density; recompiles only when the sample count changes. */
  configure(density: number) {
    const samples = focusSamples(density)
    if (this.material.defines.S3_FOCUS_SAMPLES === samples) return
    this.material.defines = { S3_FOCUS_SAMPLES: samples }
    this.material.needsUpdate = true
  }

  render(gl: WebGLRenderer, level: Exclude<FocusLevel, 'off'>, input: Texture, output: WebGLRenderTarget, time: number) {
    const { uniforms } = this
    this.focus.update(gl, time)
    const lens = lenses[level]
    uniforms.tColor.value = input
    uniforms.tFocus.value = this.focus.texture
    uniforms.maxRadius.value = lens.radius * uniforms.resolution.value.y / 1080
    uniforms.lensReach.value = lens.reach
    uniforms.nearStrength.value = lens.near
    this.painter.draw(gl, this.material, output)
  }

  dispose() {
    this.focus.dispose()
    this.material.dispose()
    this.painter.dispose()
  }
}
