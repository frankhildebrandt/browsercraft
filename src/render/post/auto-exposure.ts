import { HalfFloatType, LinearFilter, LinearMipmapLinearFilter, WebGLRenderTarget } from 'three'
import type { Texture, WebGLRenderer } from 'three'
import { ScreenPainter, screenMaterial, textureSlot } from './screen-pass'
import { TemporalValue } from './temporal-value'

const GRID = 64
/** Scene luminance that keeps the classic exposure; brighter and darker frames move away from it. */
const REFERENCE_LUMINANCE = .2
/** Fraction of the luminance difference the eye compensates; 1 would flatten every scene to the same brightness. */
const ADAPTATION = .62

/** Log luminance weighted toward the frame center, averaged by the mip chain. */
const luminanceShader = /* glsl */ `
  uniform sampler2D tColor;
  varying vec2 vUv;

  void main() {
    vec3 color = texture2D(tColor, vUv).rgb;
    float luminance = dot(color, vec3(0.2126, 0.7152, 0.0722));
    vec2 offset = vUv - 0.5;
    float weight = mix(1.0, 0.3, smoothstep(0.1, 0.5, length(offset)));
    gl_FragColor = vec4(log(max(luminance, 1e-4)) * weight, weight, 0.0, 1.0);
  }
`

const measureShader = /* glsl */ `
  uniform sampler2D tLuminance;
  float measureTarget() {
    vec2 sums = textureLod(tLuminance, vec2(0.5), ${Math.log2(GRID).toFixed(1)}).rg;
    float average = exp(sums.r / max(sums.g, 1e-4));
    return clamp(pow(${REFERENCE_LUMINANCE} / average, ${ADAPTATION}), 0.45, 1.8);
  }
`

/** Eye adaptation: dark caves open up slowly, bright snow and sky close down quickly. */
export class AutoExposure {
  private readonly painter = new ScreenPainter()
  private readonly luminance = new WebGLRenderTarget(GRID, GRID, {
    type: HalfFloatType, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true, depthBuffer: false,
  })
  private readonly luminanceUniforms = { tColor: textureSlot() }
  private readonly luminancePass = screenMaterial('luminance', luminanceShader, this.luminanceUniforms)
  private readonly exposure = new TemporalValue('exposure adaptation', measureShader,
    { tLuminance: { value: this.luminance.texture } }, .9, 2.6)

  /** Exposure multiplier in the red channel of a 1×1 texture. */
  get texture(): Texture { return this.exposure.texture }

  update(gl: WebGLRenderer, input: Texture, time: number) {
    this.luminanceUniforms.tColor.value = input
    this.painter.draw(gl, this.luminancePass, this.luminance)
    this.exposure.update(gl, time)
  }

  dispose() {
    this.luminance.dispose()
    this.luminancePass.dispose()
    this.exposure.dispose()
    this.painter.dispose()
  }
}
