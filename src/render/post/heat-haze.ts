import type { Texture, WebGLRenderer, WebGLRenderTarget } from 'three'
import type { FrameView } from './frame-view'
import { viewDepthShader } from './frame-view'
import { ScreenPainter, screenMaterial, textureSlot } from './screen-pass'

const PLUME_SAMPLES = 10

/**
 * Hot air rises from bright, deeply orange sources such as lava, embers and open flames: each pixel looks below itself
 * for heat and wobbles its lookup with a rising, turbulent offset. Warm white light from lanterns and the walls they
 * light is not saturated enough to count, and sky pixels never do.
 */
const fragmentShader = /* glsl */ `
  ${viewDepthShader}
  uniform sampler2D tColor;
  uniform float time;
  uniform float aspect;
  varying vec2 vUv;

  float heatAt(vec2 uv) {
    if (sceneDepth(uv) >= 1.0) return 0.0;
    vec3 color = texture2D(tColor, uv).rgb;
    float glow = smoothstep(1.6, 4.0, color.r);
    float warmth = clamp((color.r - color.b * 1.6) / max(color.r, 1e-3), 0.0, 1.0);
    return glow * smoothstep(0.55, 0.85, warmth);
  }

  void main() {
    float heat = 0.0;
    for (int i = 1; i <= ${PLUME_SAMPLES}; i++) {
      float below = float(i) * 0.011;
      heat += heatAt(vUv - vec2(0.0, below)) * (1.0 - float(i) / ${PLUME_SAMPLES + 1}.0);
    }
    heat = clamp(heat * 0.45, 0.0, 1.0);
    vec2 p = vUv * vec2(aspect, 1.0);
    vec2 wobble = vec2(
      sin(p.y * 48.0 - time * 7.0 + sin(p.x * 23.0 + time * 1.9) * 1.5),
      cos(p.x * 39.0 + p.y * 17.0 - time * 5.0)
    ) * 0.0012 * heat;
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
