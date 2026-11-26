import type { IUniform, Texture, WebGLRenderer } from 'three'
import { ScreenPainter, hdrTarget, screenMaterial, textureSlot } from './screen-pass'

/** Longer clock jumps (a resumed tab, a new camera shot) settle at once instead of drifting. */
const MAX_STEP = .5

/**
 * A single value that follows a GPU measurement over time without reading pixels back to the CPU.
 * `measureShader` defines `float measureTarget()`; the value rises and falls with separate speeds per second.
 */
export class TemporalValue {
  private readonly painter = new ScreenPainter()
  private readonly targets = [hdrTarget(), hdrTarget()] as const
  private readonly uniforms
  private readonly material
  private current = 0
  private fresh = true
  private lastTime = 0

  constructor(name: string, measureShader: string, uniforms: Record<string, IUniform>, rise: number, fall: number) {
    this.uniforms = { ...uniforms, tPrevious: textureSlot(), elapsed: { value: 0 }, speeds: { value: [rise, fall] } }
    this.material = screenMaterial(name, /* glsl */ `
      uniform sampler2D tPrevious;
      uniform float elapsed;
      uniform float speeds[2];
      ${measureShader}

      void main() {
        float previous = texture2D(tPrevious, vec2(0.5)).r;
        float target = measureTarget();
        if (isnan(target) || isinf(target)) target = previous;
        if (isnan(previous) || isinf(previous)) previous = target;
        float speed = target > previous ? speeds[0] : speeds[1];
        gl_FragColor = vec4(mix(previous, target, 1.0 - exp(-elapsed * speed)), 0.0, 0.0, 1.0);
      }
    `, this.uniforms)
  }

  /** The adapted value in the red channel of a 1×1 texture. */
  get texture(): Texture { return this.targets[this.current].texture }

  /** Forget the history; the next update jumps straight to the measurement. */
  reset() { this.fresh = true }

  /** Advance to `time` seconds. Still frames, clock jumps and the first frame settle at once. */
  update(gl: WebGLRenderer, time: number) {
    const elapsed = time - this.lastTime
    const step = this.fresh || elapsed <= 0 || elapsed > MAX_STEP ? 1e3 : elapsed
    this.fresh = false
    this.lastTime = time
    const previous = this.targets[this.current]
    this.current = 1 - this.current
    this.uniforms.tPrevious.value = previous.texture
    this.uniforms.elapsed.value = step
    this.painter.draw(gl, this.material, this.targets[this.current])
  }

  dispose() {
    for (const target of this.targets) target.dispose()
    this.material.dispose()
    this.painter.dispose()
  }
}
