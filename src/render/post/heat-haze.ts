import { heatColumnGlsl, heatHazeGlsl } from 'slop3.js/webgl/heat-haze'
import type { Texture, WebGLRenderer, WebGLRenderTarget } from 'three'
import type { FrameView } from './frame-view'
import { ScreenPainter, screenMaterial, textureSlot } from './screen-pass'

const fragmentShader = /* glsl */ `
  uniform highp sampler2D tDepth;
  uniform sampler2D tColor;
  uniform float time;
  uniform float aspect;
  varying vec2 vUv;

  ${heatColumnGlsl}
  ${heatHazeGlsl}
  void main() {
    float heat = s3HeatColumn(tColor, tDepth, vUv);
    vec2 wobble = s3HeatOffset(vUv, aspect, time, heat);
    gl_FragColor = texture2D(tColor, vUv + wobble);
  }
`

/** Heat shimmer above lava, campfires and torches. */
export class HeatHaze {
  private readonly painter = new ScreenPainter()
  private readonly uniforms
  private readonly material

  constructor(view: FrameView) {
    this.uniforms = { ...view.uniforms, tColor: textureSlot(), time: { value: 0 }, aspect: { value: 1 } }
    this.material = screenMaterial('heat haze', fragmentShader, this.uniforms)
  }

  render(gl: WebGLRenderer, input: Texture, output: WebGLRenderTarget, time: number) {
    const { uniforms } = this
    uniforms.tColor.value = input
    uniforms.time.value = time
    uniforms.aspect.value = output.width / Math.max(1, output.height)
    this.painter.draw(gl, this.material, output)
  }

  dispose() {
    this.material.dispose()
    this.painter.dispose()
  }
}
