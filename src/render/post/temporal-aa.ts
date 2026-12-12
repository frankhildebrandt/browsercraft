import type { PerspectiveCamera, Texture, WebGLRenderer, WebGLRenderTarget } from 'three'
import type { FrameView } from './frame-view'
import { viewDepthShader } from './frame-view'
import { ScreenPainter, hdrTarget, screenMaterial, textureSlot } from './screen-pass'

const JITTER_SAMPLES = 8

/** Element `index` (from 1) of the Halton sequence in `base`, a low-discrepancy pattern in [0, 1). */
export function halton(index: number, base: number) {
  let result = 0
  let fraction = 1 / base
  for (let rest = index; rest > 0; rest = Math.floor(rest / base), fraction /= base) result += fraction * (rest % base)
  return result
}

/**
 * Blend the reprojected history into the current frame. The history is clipped to the variance of the current
 * 3×3 neighborhood, so moving water, grass and particles do not leave ghosts. Bright samples count less
 * (Karis weights), which keeps single fireflies from smearing.
 */
const resolveShader = /* glsl */ `
  ${viewDepthShader}
  uniform sampler2D tCurrent;
  uniform sampler2D tHistory;
  uniform float historyValid;
  varying vec2 vUv;

  float weight(vec3 color) { return 1.0 / (1.0 + dot(color, vec3(0.2126, 0.7152, 0.0722))); }

  void main() {
    vec3 current = texture2D(tCurrent, vUv).rgb;
    vec2 previous = previousUv(viewPosition(vUv, sceneDepth(vUv)));
    bool missing = historyValid < 0.5 || previousValid < 0.5 || any(lessThan(previous, vec2(0.0))) || any(greaterThan(previous, vec2(1.0)));
    if (missing) { gl_FragColor = vec4(current, 1.0); return; }

    vec2 texel = 1.0 / resolution;
    vec3 sum = vec3(0.0), squares = vec3(0.0);
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec3 neighbor = x == 0 && y == 0 ? current : textureLod(tCurrent, vUv + vec2(x, y) * texel, 0.0).rgb;
      sum += neighbor;
      squares += neighbor * neighbor;
    }
    vec3 mean = sum / 9.0;
    vec3 spread = sqrt(max(squares / 9.0 - mean * mean, 0.0)) * 1.1;
    vec3 history = clamp(textureLod(tHistory, previous, 0.0).rgb, mean - spread, mean + spread);
    float motion = length((previous - vUv) * resolution);
    float blend = mix(0.08, 0.25, clamp(motion / 12.0, 0.0, 1.0));
    float currentWeight = weight(current) * blend, historyWeight = weight(history) * (1.0 - blend);
    gl_FragColor = vec4((current * currentWeight + history * historyWeight) / (currentWeight + historyWeight), 1.0);
  }
`

/** Temporal antialiasing: a subpixel camera jitter per frame, accumulated over the reprojected history. */
export class TemporalAntialiasing {
  private readonly painter = new ScreenPainter()
  private readonly history = [hdrTarget(), hdrTarget()] as const
  private readonly uniforms
  private readonly material
  private current = 0
  private frame = 0
  private valid = false

  constructor(view: FrameView) {
    this.uniforms = { ...view.uniforms, tCurrent: textureSlot(), tHistory: textureSlot(), historyValid: { value: 0 } }
    this.material = screenMaterial('temporal antialiasing', resolveShader, this.uniforms)
  }

  setSize(width: number, height: number) {
    for (const target of this.history) target.setSize(width, height)
    this.valid = false
  }

  /** Shift the projection by a subpixel offset; `camera.updateProjectionMatrix()` removes it again. */
  jitter(camera: PerspectiveCamera, width: number, height: number) {
    this.frame = this.frame % JITTER_SAMPLES + 1
    const x = (halton(this.frame, 2) - .5) * 2 / width
    const y = (halton(this.frame, 3) - .5) * 2 / height
    const { elements } = camera.projectionMatrix
    elements[8] += x
    elements[9] += y
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  }

  /** Resolve into the next history target and return it; later passes read it but never draw into it. */
  render(gl: WebGLRenderer, input: Texture): WebGLRenderTarget {
    const previous = this.history[this.current]
    this.current = 1 - this.current
    const target = this.history[this.current]
    this.uniforms.tCurrent.value = input
    this.uniforms.tHistory.value = previous.texture
    this.uniforms.historyValid.value = this.valid ? 1 : 0
    this.painter.draw(gl, this.material, target)
    this.valid = true
    return target
  }

  dispose() {
    for (const target of this.history) target.dispose()
    this.material.dispose()
    this.painter.dispose()
  }
}
