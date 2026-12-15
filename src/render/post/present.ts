import { Vector2 } from 'three'
import type { Texture, WebGLRenderer } from 'three'
import { filmGrainGlsl } from 'slop3.js/webgl/film-grain'
import { sharpenGlsl } from 'slop3.js/webgl/sharpen'
import { ScreenPainter, screenMaterial, textureSlot } from './screen-pass'

export type SharpenLevel = 'off' | 'light' | 'strong'

const sharpness: Record<SharpenLevel, number> = { off: 0, light: .45, strong: .9 }

const fragmentShader = /* glsl */ `
  ${sharpenGlsl}
  ${filmGrainGlsl}
  uniform sampler2D tColor;
  uniform vec2 texel;
  uniform float sharpness;
  uniform float grain;
  uniform float time;
  varying vec2 vUv;

  /** AMD FidelityFX contrast adaptive sharpening on the cross neighborhood: flat areas sharpen, edges do not ring. */
  vec3 sharpen(vec3 center) {
    vec3 north = texture2D(tColor, vUv + vec2(0.0, texel.y)).rgb;
    vec3 south = texture2D(tColor, vUv - vec2(0.0, texel.y)).rgb;
    vec3 east = texture2D(tColor, vUv + vec2(texel.x, 0.0)).rgb;
    vec3 west = texture2D(tColor, vUv - vec2(texel.x, 0.0)).rgb;
    return s3Sharpen(center, north, south, east, west, sharpness);
  }

  void main() {
    vec3 color = texture2D(tColor, vUv).rgb;
    if (sharpness > 0.0) color = sharpen(color);
    color = s3FilmGrain(color, gl_FragCoord.xy, time, grain);
    gl_FragColor = vec4(color, 1.0);
  }
`

/** Final pass onto the canvas: optional sharpening, grain and a light dither. */
export class Present {
  private readonly painter = new ScreenPainter()
  private readonly uniforms = {
    tColor: textureSlot(), texel: { value: new Vector2() }, sharpness: { value: 0 }, grain: { value: 0 }, time: { value: 0 },
  }
  private readonly material = screenMaterial('present', fragmentShader, this.uniforms)

  render(gl: WebGLRenderer, input: Texture, sharpen: SharpenLevel, grain: boolean, time: number) {
    const { uniforms } = this
    const { width, height } = input.image as { width: number; height: number }
    uniforms.tColor.value = input
    uniforms.texel.value.set(1 / width, 1 / height)
    uniforms.sharpness.value = sharpness[sharpen]
    uniforms.grain.value = grain ? .045 : 1 / 255
    uniforms.time.value = time
    this.painter.draw(gl, this.material, null)
  }

  dispose() {
    this.material.dispose()
    this.painter.dispose()
  }
}
