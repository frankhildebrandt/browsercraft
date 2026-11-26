import type { Texture, WebGLRenderer, WebGLRenderTarget } from 'three'
import type { FrameView } from './frame-view'
import { viewDepthShader } from './frame-view'
import { ScreenPainter, screenMaterial, screenNoiseShader, textureSlot } from './screen-pass'
import { TemporalValue } from './temporal-value'

export type FocusLevel = 'off' | 'subtle' | 'cinematic'

const SAMPLES = 32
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

/**
 * Autofocus: average the geometry on a 3×3 grid around the crosshair in diopters, the compromise a lens would pick.
 * The hand and the sky do not count; an empty grid focuses at the far limit.
 */
const focusShader = /* glsl */ `
  ${viewDepthShader}
  float measureTarget() {
    vec2 spread = vec2(0.06, 0.06 * resolution.x / resolution.y);
    float diopters = 0.0;
    float count = 0.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      float depth = sceneDepth(vec2(0.5) + vec2(x, y) * spread);
      float distance = viewDistance(depth);
      if (depth >= 1.0 || distance < ${HAND_DISTANCE}) continue;
      diopters += 1.0 / distance;
      count += 1.0;
    }
    return count > 0.0 ? clamp(count / diopters, 1.0, ${FAR_FOCUS}.0) : ${FAR_FOCUS}.0;
  }
`

/**
 * Gather blur over a golden-angle disk; a sample contributes when its own blur circle reaches this pixel.
 * Samples behind the pixel spread no further than the pixel's own circle, so background never covers a sharp foreground.
 */
const blurShader = /* glsl */ `
  ${viewDepthShader}
  ${screenNoiseShader}
  uniform sampler2D tColor;
  uniform sampler2D tFocus;
  uniform float maxRadius;
  uniform float lensReach;
  uniform float nearStrength;
  varying vec2 vUv;

  /** Thin-lens blur grows with the difference in diopters, so focusing at infinity only blurs what is close. */
  float blurRadius(float distance, float focus) {
    if (distance < ${HAND_DISTANCE}) return 0.0;
    float defocus = lensReach * (1.0 / focus - 1.0 / distance);
    return maxRadius * clamp(defocus > 0.0 ? defocus : -defocus * nearStrength, 0.0, 1.0);
  }

  void main() {
    float focus = texture2D(tFocus, vec2(0.5)).r;
    vec4 center = texture2D(tColor, vUv);
    float centerDistance = viewDistance(sceneDepth(vUv));
    float centerRadius = blurRadius(centerDistance, focus);
    vec3 sum = center.rgb;
    float weight = 1.0;
    float turn = screenNoise(gl_FragCoord.xy) * 6.2831853;
    for (int i = 0; i < ${SAMPLES}; i++) {
      float along = sqrt((float(i) + 0.5) / float(${SAMPLES}));
      float angle = float(i) * 2.3999632 + turn;
      vec2 offset = vec2(cos(angle), sin(angle)) * along * max(centerRadius, maxRadius * 0.5);
      vec2 uv = vUv + offset / resolution;
      float sampleDistance = viewDistance(sceneDepth(uv));
      float sampleRadius = blurRadius(sampleDistance, focus);
      float spread = sampleDistance > centerDistance ? min(sampleRadius, centerRadius) : sampleRadius;
      float reach = smoothstep(length(offset) - 1.0, length(offset) + 0.5, spread);
      sum += texture2D(tColor, uv).rgb * reach;
      weight += reach;
    }
    gl_FragColor = vec4(sum / weight, center.a);
  }
`

/** Depth of field with autofocus on the crosshair. */
export class DepthOfField {
  private readonly painter = new ScreenPainter()
  private readonly focus: TemporalValue
  private readonly uniforms
  private readonly material

  constructor(view: FrameView) {
    this.focus = new TemporalValue('autofocus', focusShader, view.uniforms, 3.5, 5)
    this.uniforms = {
      ...view.uniforms, tColor: textureSlot(), tFocus: textureSlot(),
      maxRadius: { value: 1 }, lensReach: { value: 1 }, nearStrength: { value: 1 },
    }
    this.material = screenMaterial('depth of field', blurShader, this.uniforms)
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
