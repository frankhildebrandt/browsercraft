import { lightShaftsGlsl, shaftMaskGlsl } from 'slop3.js/webgl/light-shafts'
import { Color, Vector2 } from 'three'
import type { Texture, WebGLRenderer, WebGLRenderTarget } from 'three'
import type { FrameView } from './frame-view'
import { viewDepthShader } from './frame-view'
import { ScreenPainter, hdrTarget, screenMaterial, screenNoiseShader, textureSlot } from './screen-pass'

/** Keep bright sky around the sun; every opaque pixel blocks the light. */
const maskShader = /* glsl */ `
  ${viewDepthShader}
  ${shaftMaskGlsl}
  uniform sampler2D tColor;
  uniform vec2 sunUv;
  uniform float aspect;
  varying vec2 vUv;

  void main() {
    if (sceneDepth(vUv) < 1.0) { gl_FragColor = vec4(0.0); return; }
    vec3 sky = texture2D(tColor, vUv).rgb;
    gl_FragColor = vec4(s3ShaftMask(sky, vUv, sunUv, aspect), 1.0);
  }
`

/** Smear the mask toward the sun (Mitchell, GPU Gems 3); a second pass with a shorter reach fills the gaps. */
const blurShader = /* glsl */ `
  uniform sampler2D tInput;
  uniform vec2 sunUv;
  uniform float reach;
  varying vec2 vUv;

  ${screenNoiseShader}
  ${lightShaftsGlsl}
  void main() {
    gl_FragColor = vec4(s3LightShafts(tInput, vUv, sunUv, reach, screenNoise(gl_FragCoord.xy)), 1.0);
  }
`

const compositeShader = /* glsl */ `
  uniform sampler2D tColor;
  uniform sampler2D tShafts;
  uniform vec3 shaftColor;
  varying vec2 vUv;

  void main() {
    vec4 color = texture2D(tColor, vUv);
    gl_FragColor = vec4(color.rgb + texture2D(tShafts, vUv).rgb * shaftColor, color.a);
  }
`

/** Crepuscular rays through trees, windows and ridges, traced at half resolution from the depth buffer. */
export class LightShafts {
  private readonly painter = new ScreenPainter()
  private readonly sunUv = { value: new Vector2() }
  private readonly maskUniforms
  private readonly mask
  private readonly blurUniforms = { tInput: textureSlot(), sunUv: this.sunUv, reach: { value: 1 } }
  private readonly blur = screenMaterial('light shaft blur', blurShader, this.blurUniforms)
  private readonly compositeUniforms = { tColor: textureSlot(), tShafts: textureSlot(), shaftColor: { value: new Color() } }
  private readonly composite = screenMaterial('light shaft composite', compositeShader, this.compositeUniforms)
  private readonly targets = [hdrTarget(), hdrTarget()] as const

  constructor(private readonly view: FrameView) {
    this.maskUniforms = { ...view.uniforms, tColor: textureSlot(), sunUv: this.sunUv, aspect: { value: 1 } }
    this.mask = screenMaterial('light shaft mask', maskShader, this.maskUniforms)
  }

  setSize(width: number, height: number) {
    for (const target of this.targets) target.setSize(Math.max(1, width >> 1), Math.max(1, height >> 1))
    this.maskUniforms.aspect.value = width / Math.max(1, height)
  }

  /** Whether the sun is high enough, in front of the camera and close enough to the frame to cast rays. */
  get visible() {
    const { sunScreen, sunStrength } = this.view
    return sunStrength > .01 && sunScreen.z > 0 && Math.abs(sunScreen.x - .5) < 1.1 && Math.abs(sunScreen.y - .5) < 1.1
  }

  render(gl: WebGLRenderer, input: Texture, output: WebGLRenderTarget) {
    const { view, painter, targets: [first, second] } = this
    this.sunUv.value.set(view.sunScreen.x, view.sunScreen.y)
    this.maskUniforms.tColor.value = input
    painter.draw(gl, this.mask, first)
    this.blurUniforms.tInput.value = first.texture
    this.blurUniforms.reach.value = .9
    painter.draw(gl, this.blur, second)
    this.blurUniforms.tInput.value = second.texture
    this.blurUniforms.reach.value = .25
    painter.draw(gl, this.blur, first)
    const edge = Math.max(Math.abs(view.sunScreen.x - .5), Math.abs(view.sunScreen.y - .5))
    const fade = 1 - Math.min(1, Math.max(0, (edge - .5) / .6))
    this.compositeUniforms.shaftColor.value.copy(view.sunColor).multiplyScalar(.4 * view.sunStrength * fade)
    this.compositeUniforms.tColor.value = input
    this.compositeUniforms.tShafts.value = first.texture
    painter.draw(gl, this.composite, output)
  }

  dispose() {
    for (const target of this.targets) target.dispose()
    for (const material of [this.mask, this.blur, this.composite]) material.dispose()
    this.painter.dispose()
  }
}
