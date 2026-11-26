import type { Texture, WebGLRenderer, WebGLRenderTarget } from 'three'
import type { FrameView } from './frame-view'
import { viewDepthShader } from './frame-view'
import { ScreenPainter, hdrTarget, screenMaterial, screenNoiseShader, textureSlot } from './screen-pass'

export type BounceLevel = 'off' | 'on' | 'strong'

const DIRECTIONS = 6
const STEPS = 6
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
  uniform sampler2D tColor;
  varying vec2 vUv;

  vec3 viewAt(vec2 uv) { return viewPosition(uv, sceneDepth(uv)); }

  /** Surface normal from neighboring depth samples, picking the closer side to avoid smearing across edges. */
  vec3 depthNormal(vec2 uv, vec3 center) {
    vec2 texel = 2.0 / resolution;
    vec3 right = viewAt(uv + vec2(texel.x, 0.0)) - center, left = center - viewAt(uv - vec2(texel.x, 0.0));
    vec3 up = viewAt(uv + vec2(0.0, texel.y)) - center, down = center - viewAt(uv - vec2(0.0, texel.y));
    vec3 dx = abs(right.z) < abs(left.z) ? right : left;
    vec3 dy = abs(up.z) < abs(down.z) ? up : down;
    return safeNormalize(cross(dx, dy));
  }

  void main() {
    float depth = sceneDepth(vUv);
    if (depth >= 1.0) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
    vec3 position = viewPosition(vUv, depth);
    vec3 normal = depthNormal(vUv, position);
    float pixelsPerMeter = resolution.y * cameraProjection[1][1] * 0.5 / max(-position.z, 0.1);
    float radius = clamp(${REACH.toFixed(1)} * pixelsPerMeter, 6.0, resolution.y * 0.22);
    float turn = screenNoise(gl_FragCoord.xy) * 6.2831853;
    float shift = screenNoise(gl_FragCoord.yx + 17.0);
    vec3 gathered = vec3(0.0);
    for (int d = 0; d < ${DIRECTIONS}; d++) {
      float angle = turn + float(d) * ${(2 * Math.PI / DIRECTIONS).toFixed(6)};
      vec2 direction = vec2(cos(angle), sin(angle));
      for (int s = 0; s < ${STEPS}; s++) {
        float along = (float(s) + shift) / float(${STEPS});
        vec2 uv = vUv + direction * along * along * radius / resolution;
        if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) break;
        float sampleDepth = sceneDepth(uv);
        if (sampleDepth >= 1.0) continue;
        vec3 toward = viewPosition(uv, sampleDepth) - position;
        float distance = length(toward);
        if (distance > ${REACH.toFixed(1)} || distance < 0.02) continue;
        float facing = dot(normal, toward / distance);
        if (facing <= 0.05) continue;
        gathered += texture2D(tColor, uv).rgb * facing / (1.0 + distance * distance);
      }
    }
    gl_FragColor = vec4(gathered / float(${DIRECTIONS * STEPS}), 1.0);
  }
`

/** Add the gathered bounce to the visible surface share in alpha, tinted by its own color as a stand-in for albedo. */
const compositeShader = /* glsl */ `
  ${viewDepthShader}
  uniform sampler2D tColor;
  uniform sampler2D tBounce;
  uniform float strength;
  varying vec2 vUv;

  void main() {
    vec4 color = texture2D(tColor, vUv);
    if (sceneDepth(vUv) >= 1.0) { gl_FragColor = color; return; }
    vec3 bounce = texture2D(tBounce, vUv).rgb;
    vec3 albedo = color.rgb / (dot(color.rgb, vec3(0.2126, 0.7152, 0.0722)) + 0.35);
    float surface = clamp(color.a, 0.0, 1.0);
    gl_FragColor = vec4(color.rgb + bounce * clamp(albedo, 0.0, 2.0) * strength * surface, color.a);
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
