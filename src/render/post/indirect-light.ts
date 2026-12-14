import { depthNormalAtGlsl, depthNormalsGlsl } from 'slop3.js/webgl/depth-normals'
import { bounceCompositeGlsl, indirectLightGlsl } from 'slop3.js/webgl/indirect-light'
import type { Texture, WebGLRenderer, WebGLRenderTarget } from 'three'
import type { FrameView } from './frame-view'
import { viewDepthShader } from './frame-view'
import { ScreenPainter, hdrTarget, screenMaterial, screenNoiseShader, textureSlot } from './screen-pass'

export type BounceLevel = 'off' | 'on' | 'strong'

/** World radius (meters) the bounce gathers from, and how much of the gathered light a surface passes on. */
const REACH = 3.2
const strengths = { on: 1.4, strong: 2.6 } as const

/**
 * One bounce of light gathered in screen space: each pixel looks along several directions on the depth buffer and
 * collects the lit color of the surfaces it sees above its own surface, weighted by angle and distance.
 */
const gatherShader = /* glsl */ `
  ${viewDepthShader}
  ${screenNoiseShader}
  ${depthNormalsGlsl}
  ${depthNormalAtGlsl}
  ${indirectLightGlsl}
  uniform sampler2D tColor;
  varying vec2 vUv;

  void main() {
    float depth = sceneDepth(vUv);
    if (depth >= 1.0) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
    vec3 position = viewPosition(vUv, depth);
    vec3 normal = s3NormalAt(tDepth, vUv, 2.0 / resolution, position, cameraProjectionInverse);
    vec2 jitter = vec2(screenNoise(gl_FragCoord.xy), screenNoise(gl_FragCoord.yx + 17.0));
    vec3 light = s3GatherLight(tColor, tDepth, vUv, position, normal, resolution,
                               cameraProjectionInverse, cameraProjection[1][1], ${REACH.toFixed(1)}, jitter);
    gl_FragColor = vec4(light, 1.0);
  }
`

/** Add the gathered bounce to the visible surface share in alpha, tinted by its own color as a stand-in for albedo. */
const compositeShader = /* glsl */ `
  ${viewDepthShader}
  uniform sampler2D tColor;
  ${bounceCompositeGlsl}
  uniform sampler2D tBounce;
  uniform float strength;
  varying vec2 vUv;

  void main() {
    vec4 color = texture2D(tColor, vUv);
    if (sceneDepth(vUv) >= 1.0) { gl_FragColor = color; return; }
    vec3 bounce = texture2D(tBounce, vUv).rgb;
    gl_FragColor = vec4(s3BounceComposite(color.rgb, bounce, strength, color.a), color.a);
  }
`

/** Screen-space global illumination: grass tints walls green, torchlight warms the floor, colors bleed into corners. */
export class IndirectLight {
  private readonly painter = new ScreenPainter()
  private readonly bounce = hdrTarget()
  private readonly gatherUniforms
  private readonly gather
  private readonly compositeUniforms
  private readonly composite

  constructor(view: FrameView) {
    this.gatherUniforms = { ...view.uniforms, tColor: textureSlot() }
    this.gather = screenMaterial('indirect light gather', gatherShader, this.gatherUniforms)
    this.compositeUniforms = { ...view.uniforms, tColor: textureSlot(), tBounce: { value: this.bounce.texture }, strength: { value: 1 } }
    this.composite = screenMaterial('indirect light composite', compositeShader, this.compositeUniforms)
  }

  setSize(width: number, height: number) {
    this.bounce.setSize(Math.max(1, width >> 1), Math.max(1, height >> 1))
  }

  render(gl: WebGLRenderer, level: Exclude<BounceLevel, 'off'>, input: Texture, output: WebGLRenderTarget) {
    this.gatherUniforms.tColor.value = input
    this.painter.draw(gl, this.gather, this.bounce)
    this.compositeUniforms.tColor.value = input
    this.compositeUniforms.strength.value = strengths[level]
    this.painter.draw(gl, this.composite, output)
  }

  dispose() {
    this.bounce.dispose()
    this.gather.dispose()
    this.composite.dispose()
    this.painter.dispose()
  }
}
