import { Matrix4 } from 'three'
import type { PerspectiveCamera, Texture, WebGLRenderer } from 'three'
import type { FrameView } from './frame-view'
import { viewDepthShader } from './frame-view'
import { ScreenPainter, hdrTarget, screenMaterial, textureSlot } from './screen-pass'

/** Store the lit HDR color and its view distance; reflections of the next frame trace through it. */
const captureShader = /* glsl */ `
  ${viewDepthShader}
  uniform sampler2D tColor;
  varying vec2 vUv;

  void main() {
    gl_FragColor = vec4(texture2D(tColor, vUv).rgb, viewDistance(sceneDepth(vUv)));
  }
`

/**
 * The previous frame at half resolution for screen-space reflections, plus the matrix that maps the current
 * view space into its clip space. Materials read `uniforms` while the next frame draws.
 */
export class FrameHistory {
  readonly uniforms = {
    reflectionHistory: textureSlot(),
    reflectionReproject: { value: new Matrix4() },
    reflectionActive: { value: 0 },
  }
  private readonly painter = new ScreenPainter()
  private readonly target = hdrTarget()
  private readonly captureUniforms
  private readonly material
  private readonly previousViewProjection = new Matrix4()
  private captured = false

  constructor(view: FrameView) {
    this.captureUniforms = { ...view.uniforms, tColor: textureSlot() }
    this.material = screenMaterial('frame history', captureShader, this.captureUniforms)
  }

  setSize(width: number, height: number) {
    this.target.setSize(Math.max(1, width >> 1), Math.max(1, height >> 1))
    this.captured = false
  }

  /** Point materials at the stored frame, reprojected for the camera about to draw. */
  prepare(enabled: boolean, camera: PerspectiveCamera) {
    const { uniforms } = this
    if (!enabled) this.captured = false
    uniforms.reflectionActive.value = this.captured ? 1 : 0
    uniforms.reflectionHistory.value = this.captured ? this.target.texture : null
    uniforms.reflectionReproject.value.multiplyMatrices(this.previousViewProjection, camera.matrixWorld)
  }

  /** Stop tracing for passes with another camera, such as the water mirror; `prepare` resumes it. */
  suspend() { this.uniforms.reflectionActive.value = 0 }

  capture(gl: WebGLRenderer, color: Texture, camera: PerspectiveCamera) {
    this.captureUniforms.tColor.value = color
    this.painter.draw(gl, this.material, this.target)
    this.previousViewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    this.captured = true
  }

  dispose() {
    this.target.dispose()
    this.material.dispose()
    this.painter.dispose()
  }
}
