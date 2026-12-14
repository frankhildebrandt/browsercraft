import { motionBlurGlsl, shutterTravelGlsl } from 'slop3.js/webgl/motion-blur'
import type { Texture, WebGLRenderer, WebGLRenderTarget } from 'three'
import type { FrameView } from './frame-view'
import { reprojectionShader } from './frame-view'
import { ScreenPainter, screenMaterial, screenNoiseShader, textureSlot } from './screen-pass'

export type ShutterLevel = 'off' | 'subtle' | 'cinematic'

/** Share of a 60 Hz frame the virtual shutter stays open, like a 180° (cinematic) or 90° (subtle) shutter. */
const shutters = { subtle: .25, cinematic: .5 } as const
const REFERENCE_FRAME = 1 / 60
/** Longest streak as a share of the screen height, so a fast turn does not smear the frame into noise. */
const MAX_STREAK = .06

/** Camera motion blur: the screen-space travel of each pixel since the last frame, sampled along a jittered line. */
const fragmentShader = /* glsl */ `
  ${reprojectionShader}
  ${screenNoiseShader}
  ${shutterTravelGlsl}
  ${motionBlurGlsl}
  uniform sampler2D tColor;
  uniform float shutter;
  varying vec2 vUv;

  void main() {
    vec4 color = texture2D(tColor, vUv);
    if (previousValid < 0.5 || shutter <= 0.0) { gl_FragColor = color; return; }
    vec2 previous = previousUv(viewPosition(vUv, sceneDepth(vUv)));
    if (previous.x < -0.5) { gl_FragColor = color; return; }
    vec3 movement = s3ShutterTravel(vUv, previous, resolution, shutter);
    if (movement.z < 0.0006) { gl_FragColor = color; return; }
    vec2 travel = movement.xy * min(1.0, ${MAX_STREAK} / movement.z);
    float offset = screenNoise(gl_FragCoord.xy);
    gl_FragColor = vec4(s3MotionBlur(tColor, vUv, travel, offset), color.a);
  }
`

/** Camera motion blur for turns, sprints and glider flights. Hand and tool join later and stay sharp. */
export class MotionBlur {
  private readonly painter = new ScreenPainter()
  private readonly uniforms
  private readonly material

  constructor(private readonly view: FrameView) {
    this.uniforms = { ...view.uniforms, tColor: textureSlot(), shutter: { value: 0 } }
    this.material = screenMaterial('motion blur', fragmentShader, this.uniforms)
  }

  /** The shutter scales with the frame time, so the streak length matches the motion during an open shutter. */
  render(gl: WebGLRenderer, level: Exclude<ShutterLevel, 'off'>, input: Texture, output: WebGLRenderTarget) {
    const { elapsed } = this.view
    this.uniforms.tColor.value = input
    this.uniforms.shutter.value = elapsed > 0 ? shutters[level] * Math.min(2, REFERENCE_FRAME / Math.max(elapsed, 1 / 240)) : 0
    this.painter.draw(gl, this.material, output)
  }

  dispose() {
    this.material.dispose()
    this.painter.dispose()
  }
}
