import { anamorphicStreakGlsl } from 'slop3.js/webgl/anamorphic-streak'
import { flareBrightGlsl, lensGhostsGlsl } from 'slop3.js/webgl/lens-ghosts'
import { Color, DataTexture, LinearFilter, RGBAFormat, Vector2 } from 'three'
import type { Texture, WebGLRenderer, WebGLRenderTarget } from 'three'
import type { FrameView } from './frame-view'
import { ScreenPainter, hdrTarget, screenMaterial, textureSlot } from './screen-pass'

const DIRT_SIZE = 256

/** Only glaring sources above the HDR threshold feed the flare passes. */
const brightShader = /* glsl */ `
  uniform sampler2D tColor;
  varying vec2 vUv;
  ${flareBrightGlsl}
  void main() {
    gl_FragColor = vec4(s3FlareBright(texture2D(tColor, vUv).rgb, 3.0), 1.0);
  }
`

const ghostShader = /* glsl */ `
  uniform sampler2D tBright;
  varying vec2 vUv;
  ${lensGhostsGlsl}
  void main() {
    gl_FragColor = vec4(s3LensGhosts(tBright, vUv), 1.0);
  }
`

/** Horizontal smear of the bright light, like the streak of an anamorphic lens. */
const streakShader = /* glsl */ `
  uniform sampler2D tBright;
  uniform vec2 stride;
  varying vec2 vUv;
  ${anamorphicStreakGlsl}
  void main() {
    gl_FragColor = vec4(s3Streak(tBright, vUv, stride), 1.0);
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
