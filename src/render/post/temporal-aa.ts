import { temporalResolveGlsl } from 'slop3.js/webgl/temporal-resolve'
import { jitterProjection } from 'slop3.js/three/temporal-camera'
import type { PerspectiveCamera, Texture, WebGLRenderer, WebGLRenderTarget } from 'three'
import type { FrameView } from './frame-view'
import { reprojectionShader } from './frame-view'
import { ScreenPainter, hdrTarget, screenMaterial, textureSlot } from './screen-pass'

const resolveShader = /* glsl */ `
  ${reprojectionShader}
  ${temporalResolveGlsl}
  uniform sampler2D tCurrent;
  uniform sampler2D tHistory;
  uniform float historyValid;
  varying vec2 vUv;

  void main() {
    float valid = min(historyValid, previousValid);
    gl_FragColor = vec4(s3TemporalResolve(tCurrent, tHistory, vUv, previousUv(viewPosition(vUv, sceneDepth(vUv))), resolution, valid), 1.0);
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
    jitterProjection(camera, width, height, this.frame++)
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
