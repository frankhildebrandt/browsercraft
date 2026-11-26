import type { Texture, WebGLRenderer, WebGLRenderTarget } from 'three'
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

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

  float noise(vec2 p) {
    vec2 cell = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(cell), hash(cell + vec2(1, 0)), f.x), mix(hash(cell + vec2(0, 1)), hash(cell + 1.0), f.x), f.y);
  }

  /**
   * One layer of drops on a grid: each cell holds a drop that sits, then slides down and leaves a thin trail.
   * Returns the refraction offset in xy and the coverage in z.
   */
  vec3 drops(vec2 uv, float scale, float speed) {
    vec2 grid = uv * vec2(aspect, 1.0) * scale;
    vec2 cell = floor(grid);
    float seed = hash(cell);
    if (seed > rain * 0.9 + 0.05) return vec3(0.0);
    float life = fract(time * speed * (0.4 + seed) + seed * 7.0);
    vec2 local = fract(grid) - 0.5;
    float slide = smoothstep(0.35, 1.0, life);
    vec2 center = vec2((hash(cell + 3.1) - 0.5) * 0.6, 0.35 - slide * 0.8);
    vec2 offset = (local - center) * vec2(1.0, 1.0 + slide * 0.6);
    float radius = mix(0.13, 0.2, hash(cell + 9.4));
    float drop = smoothstep(radius, radius * 0.55, length(offset));
    float trail = smoothstep(0.05, 0.0, abs(local.x - center.x)) * step(center.y, local.y) * smoothstep(0.5, 0.0, local.y - center.y) * slide * 0.35;
    return vec3(offset * drop * 1.8, max(drop, trail));
  }

  /** Feathery ice that grows in from the frame edge. */
  float frostAt(vec2 uv) {
    vec2 centered = (uv - 0.5) * vec2(aspect, 1.0);
    float edge = smoothstep(0.35, 0.95, length(centered) * 1.25 + (noise(uv * 9.0) - 0.5) * 0.35);
    float crystals = noise(uv * 70.0) * 0.6 + noise(uv * 160.0 + 4.2) * 0.4;
    return clamp(edge * frost * 1.6 - (1.0 - crystals) * 0.5, 0.0, 1.0);
  }

  void main() {
    vec2 uv = vUv;
    if (underwater > 0.0) {
      uv += vec2(sin(uv.y * 26.0 + time * 1.7), cos(uv.x * 21.0 + time * 1.3)) * 0.0024 * underwater;
    }
    vec3 wet = vec3(0.0);
    if (rain > 0.0) {
      vec3 large = drops(uv, 5.0, 0.22);
      vec3 small = drops(uv + 0.37, 11.0, 0.35);
      wet = large.z > small.z ? large : small;
      uv += wet.xy * 0.09;
    }
    float ice = frost > 0.0 ? frostAt(vUv) : 0.0;
    if (ice > 0.0) uv += (vec2(noise(vUv * 120.0), noise(vUv * 120.0 + 7.7)) - 0.5) * 0.012 * ice;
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
