import type { Texture, WebGLRenderer, WebGLRenderTarget } from 'three'
import { lensDropsGlsl, lensHashGlsl } from 'slop3.js/webgl/lens-drops'
import { lensFrostGlsl } from 'slop3.js/webgl/lens-frost'
import { lensRippleGlsl } from 'slop3.js/webgl/radial-lens'
import { ScreenPainter, screenMaterial, textureSlot } from './screen-pass'

/** How strongly rain, frost and water act on the lens this frame, each from 0 to 1. */
export interface LensWeatherState {
  rain: number
  frost: number
  underwater: number
}

const fragmentShader = /* glsl */ `
  uniform sampler2D tColor;
  uniform float rain;
  uniform float frost;
  uniform float underwater;
  uniform float time;
  uniform float aspect;
  varying vec2 vUv;

  ${lensHashGlsl}
  ${lensDropsGlsl}
  ${lensFrostGlsl}
  ${lensRippleGlsl}

  void main() {
    vec2 uv = vUv;
    if (underwater > 0.0) uv += s3LensRipple(uv, time, underwater);
    vec3 wet = vec3(0.0);
    if (rain > 0.0) {
      vec3 large = s3Drops(uv, aspect, 5.0, time, 0.22, rain);
      vec3 small = s3Drops(uv + 0.37, aspect, 11.0, time, 0.35, rain);
      wet = large.z > small.z ? large : small;
      uv += wet.xy * 0.09;
    }
    float ice = frost > 0.0 ? s3Frost(vUv, aspect, frost) : 0.0;
    if (ice > 0.0) uv += (vec2(s3LensNoise(vUv * 120.0), s3LensNoise(vUv * 120.0 + 7.7)) - 0.5) * 0.012 * ice;
    vec3 color = texture2D(tColor, uv).rgb;
    color += wet.z * 0.04;
    color = mix(color, vec3(0.86, 0.93, 1.0), ice * 0.75);
    gl_FragColor = vec4(color, 1.0);
  }
`

/** Rain drops running over the lens, frost from the frame edge in snow, and a wavering picture under water. */
export class LensWeather {
  private readonly painter = new ScreenPainter()
  private readonly uniforms = {
    tColor: textureSlot(), rain: { value: 0 }, frost: { value: 0 }, underwater: { value: 0 }, time: { value: 0 }, aspect: { value: 1 },
  }
  private readonly material = screenMaterial('lens weather', fragmentShader, this.uniforms)

  /** Whether anything acts on the lens; otherwise the pass is skipped. */
  static active({ rain, frost, underwater }: LensWeatherState) { return rain > .01 || frost > .01 || underwater > 0 }

  render(gl: WebGLRenderer, state: LensWeatherState, input: Texture, output: WebGLRenderTarget, time: number) {
    const { uniforms } = this
    uniforms.tColor.value = input
    uniforms.rain.value = state.rain
    uniforms.frost.value = state.frost
    uniforms.underwater.value = state.underwater
    uniforms.time.value = time
    uniforms.aspect.value = output.width / Math.max(1, output.height)
    this.painter.draw(gl, this.material, output)
  }

  dispose() {
    this.material.dispose()
    this.painter.dispose()
  }
}
