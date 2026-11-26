import { Color, DataTexture, LinearFilter, RGBAFormat, Vector2 } from 'three'
import type { Texture, WebGLRenderer, WebGLRenderTarget } from 'three'
import type { FrameView } from './frame-view'
import { ScreenPainter, hdrTarget, screenMaterial, textureSlot } from './screen-pass'

const DIRT_SIZE = 256
const GHOSTS = 6
const STREAK_TAPS = 12

/**
 * Only glaring light feeds the lens: the sun, open flames and lava, not a lamp-lit wall. The excess is compressed, so the sun disk,
 * which can be a hundred times brighter than white, does not drown the frame in ghosts.
 */
const brightShader = /* glsl */ `
  uniform sampler2D tColor;
  varying vec2 vUv;
  void main() {
    vec3 excess = max(texture2D(tColor, vUv).rgb - 3.0, 0.0);
    gl_FragColor = vec4(excess / (1.0 + max(excess.r, max(excess.g, excess.b))), 1.0);
  }
`

/** Ghosts mirrored through the lens center with chromatic spread, plus a ring halo (John Chapman's pseudo flare). */
const ghostShader = /* glsl */ `
  uniform sampler2D tBright;
  varying vec2 vUv;

  vec3 spread(vec2 uv, vec2 direction) {
    return vec3(texture2D(tBright, uv + direction * 0.006).r, texture2D(tBright, uv).g, texture2D(tBright, uv - direction * 0.006).b);
  }

  vec3 tint(float position) {
    return 0.6 + 0.4 * cos(6.2831853 * (position + vec3(0.0, 0.33, 0.67)));
  }

  void main() {
    vec2 mirrored = vec2(1.0) - vUv;
    vec2 ghostStep = (vec2(0.5) - mirrored) * 0.34;
    vec2 direction = normalize(ghostStep + 1e-5);
    vec3 result = vec3(0.0);
    for (int i = 0; i < ${GHOSTS}; i++) {
      vec2 uv = fract(mirrored + ghostStep * float(i));
      float weight = pow(1.0 - length(vec2(0.5) - uv) / 0.7071, 8.0);
      result += spread(uv, direction) * weight * tint(float(i) / ${GHOSTS}.0);
    }
    vec2 halo = fract(mirrored + direction * 0.42);
    float ring = pow(1.0 - length(vec2(0.5) - halo) / 0.7071, 6.0);
    result += spread(halo, direction) * ring * vec3(0.6, 0.75, 1.0);
    gl_FragColor = vec4(result, 1.0);
  }
`

/** Horizontal smear of the bright light, like the streak of an anamorphic lens. */
const streakShader = /* glsl */ `
  uniform sampler2D tBright;
  uniform vec2 stride;
  varying vec2 vUv;
  void main() {
    vec3 sum = vec3(0.0);
    for (int i = -${STREAK_TAPS}; i <= ${STREAK_TAPS}; i++) {
      float weight = exp(-abs(float(i)) * 0.18);
      sum += texture2D(tBright, vUv + stride * float(i)).rgb * weight;
    }
    gl_FragColor = vec4(sum * 0.09, 1.0);
  }
`

/** Add flare and streak; dust and smudges on the lens light up with them and with the sun in the frame. */
const compositeShader = /* glsl */ `
  uniform sampler2D tColor;
  uniform sampler2D tGhosts;
  uniform sampler2D tStreak;
  uniform sampler2D tDirt;
  uniform vec2 sunUv;
  uniform vec3 sunGlow;
  uniform float aspect;
  varying vec2 vUv;

  void main() {
    vec4 color = texture2D(tColor, vUv);
    float dirt = texture2D(tDirt, vUv * vec2(aspect, 1.0) * 0.5).r;
    vec3 flare = texture2D(tGhosts, vUv).rgb * 0.25 + texture2D(tStreak, vUv).rgb * vec3(0.4, 0.55, 0.9);
    vec2 toSun = (vUv - sunUv) * vec2(aspect, 1.0);
    vec3 backlight = sunGlow * exp(-dot(toSun, toSun) * 3.0);
    gl_FragColor = vec4(color.rgb + flare * (0.4 + dirt * 1.6) + backlight * dirt, color.a);
  }
`

/** Seeded soft blobs and streaks, the dust and fingerprints of a well-used lens. */
function lensDirt() {
  const pixels = new Uint8Array(DIRT_SIZE * DIRT_SIZE * 4)
  const value = new Float32Array(DIRT_SIZE * DIRT_SIZE)
  let seed = 0x5eed
  const random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32
  for (let blob = 0; blob < 140; blob++) {
    const cx = random() * DIRT_SIZE, cy = random() * DIRT_SIZE
    const radius = 2 + random() ** 3 * 22, strength = .15 + random() * .5
    for (let y = Math.floor(cy - radius); y <= cy + radius; y++) for (let x = Math.floor(cx - radius); x <= cx + radius; x++) {
      const distance = Math.hypot(x - cx, y - cy) / radius
      if (distance >= 1) continue
      const index = ((y + DIRT_SIZE) % DIRT_SIZE) * DIRT_SIZE + (x + DIRT_SIZE) % DIRT_SIZE
      value[index] += strength * (1 - distance * distance) * (distance > .75 ? 1.4 : 1)
    }
  }
  value.forEach((amount, index) => pixels.fill(Math.min(255, amount * 255), index * 4, index * 4 + 4))
  const texture = new DataTexture(pixels, DIRT_SIZE, DIRT_SIZE, RGBAFormat)
  texture.magFilter = texture.minFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

/** Lens flare ghosts, halo, anamorphic streaks and lens dirt, traced at quarter resolution. */
export class LensFlare {
  private readonly painter = new ScreenPainter()
  private readonly bright = hdrTarget()
  private readonly ghosts = hdrTarget()
  private readonly streaks = [hdrTarget(), hdrTarget()] as const
  private readonly brightUniforms = { tColor: textureSlot() }
  private readonly brightPass = screenMaterial('flare bright', brightShader, this.brightUniforms)
  private readonly ghostPass = screenMaterial('flare ghosts', ghostShader, { tBright: { value: this.bright.texture } })
  private readonly streakUniforms = { tBright: textureSlot(), stride: { value: new Vector2() } }
  private readonly streakPass = screenMaterial('flare streak', streakShader, this.streakUniforms)
  private readonly compositeUniforms = {
    tColor: textureSlot(), tGhosts: { value: this.ghosts.texture }, tStreak: { value: this.streaks[1].texture },
    tDirt: { value: lensDirt() }, sunUv: { value: new Vector2() }, sunGlow: { value: new Color() },
    aspect: { value: 1 },
  }
  private readonly composite = screenMaterial('flare composite', compositeShader, this.compositeUniforms)

  constructor(private readonly view: FrameView) {}

  setSize(width: number, height: number) {
    for (const target of [this.bright, this.ghosts, ...this.streaks]) target.setSize(Math.max(1, width >> 2), Math.max(1, height >> 2))
    this.compositeUniforms.aspect.value = width / Math.max(1, height)
  }

  render(gl: WebGLRenderer, input: Texture, output: WebGLRenderTarget) {
    const { painter, view, streaks: [first, second] } = this
    this.brightUniforms.tColor.value = input
    painter.draw(gl, this.brightPass, this.bright)
    painter.draw(gl, this.ghostPass, this.ghosts)
    const texel = 1 / this.bright.width
    this.streakUniforms.tBright.value = this.bright.texture
    this.streakUniforms.stride.value.set(texel * 1.5, 0)
    painter.draw(gl, this.streakPass, first)
    this.streakUniforms.tBright.value = first.texture
    this.streakUniforms.stride.value.set(texel * 6, 0)
    painter.draw(gl, this.streakPass, second)
    const { sunScreen, sunStrength } = view
    this.compositeUniforms.sunUv.value.set(sunScreen.x, sunScreen.y)
    this.compositeUniforms.sunGlow.value.copy(view.sunColor).multiplyScalar(sunScreen.z * sunStrength * .3)
    this.compositeUniforms.tColor.value = input
    painter.draw(gl, this.composite, output)
  }

  dispose() {
    for (const target of [this.bright, this.ghosts, ...this.streaks]) target.dispose()
    for (const material of [this.brightPass, this.ghostPass, this.streakPass, this.composite]) material.dispose()
    this.compositeUniforms.tDirt.value.dispose()
    this.painter.dispose()
  }
}
