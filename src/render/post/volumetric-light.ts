import { Color, Matrix4, Vector3 } from 'three'
import type { Texture, WebGLRenderer, WebGLRenderTarget } from 'three'
import type { FrameView } from './frame-view'
import { viewDepthShader } from './frame-view'
import { ScreenPainter, hdrTarget, screenMaterial, screenNoiseShader, textureSlot } from './screen-pass'

export type HazeLevel = 'off' | 'on' | 'dense'

const STEPS = 28
/** Meters the march covers at most; the shadow map ends around there anyway. */
const MAX_DISTANCE = 110
/** Base scattering density per meter for each level; fog and mist add to it. */
const densities = { on: .0045, dense: .011 } as const
/** Henyey-Greenstein asymmetry: light scatters mostly forward, so the air glows toward the sun. */
const FORWARD_SCATTER = .62

/** The sun shadow the march samples; null while shadows are off, which lets light through everywhere. */
export interface SunShadow {
  map: Texture
  matrix: Matrix4
}

const marchShader = /* glsl */ `
  ${viewDepthShader}
  ${screenNoiseShader}
  #ifdef USE_SUN_SHADOW
    uniform highp sampler2DShadow sunShadow;
  #endif
  uniform mat4 sunShadowMatrix;
  uniform vec3 sunWorld;
  uniform float density;
  varying vec2 vUv;

  float sunVisibility(vec3 world) {
    #ifdef USE_SUN_SHADOW
      vec4 coord = sunShadowMatrix * vec4(world, 1.0);
      coord.xyz /= coord.w;
      if (any(lessThan(coord.xyz, vec3(0.0))) || any(greaterThan(coord.xyz, vec3(1.0)))) return 1.0;
      return texture(sunShadow, vec3(coord.xy, coord.z - 0.0006));
    #else
      return 1.0;
    #endif
  }

  float phase(float cosine) {
    float g = ${FORWARD_SCATTER};
    return (1.0 - g * g) / (12.566371 * pow(1.0 + g * g - 2.0 * g * cosine, 1.5));
  }

  void main() {
    float depth = sceneDepth(vUv);
    vec3 view = viewPosition(vUv, min(depth, 0.99999));
    float reach = depth >= 1.0 ? ${MAX_DISTANCE}.0 : min(length(view), ${MAX_DISTANCE}.0);
    vec3 origin = cameraWorld[3].xyz;
    vec3 ray = normalize(mat3(cameraWorld) * view);
    float stride = reach / float(${STEPS});
    float travel = stride * screenNoise(gl_FragCoord.xy);
    float scattered = 0.0;
    for (int i = 0; i < ${STEPS}; i++) {
      scattered += sunVisibility(origin + ray * travel) * exp(-density * travel);
      travel += stride;
    }
    float light = scattered * stride * density * phase(dot(ray, sunWorld));
    gl_FragColor = vec4(vec3(light), 1.0);
  }
`

const compositeShader = /* glsl */ `
  uniform sampler2D tColor;
  uniform sampler2D tHaze;
  uniform vec3 sunColor;
  varying vec2 vUv;

  void main() {
    vec4 color = texture2D(tColor, vUv);
    gl_FragColor = vec4(color.rgb + texture2D(tHaze, vUv).r * sunColor, color.a);
  }
`

/**
 * Volumetric sunlight: the view ray marches through the sun shadow map, so light beams fall through leaves,
 * windows and gaps in the walls, and the shadowed air behind trees and houses stays dark.
 */
export class VolumetricLight {
  private readonly painter = new ScreenPainter()
  private readonly haze = hdrTarget()
  private readonly marchUniforms
  private readonly march
  private readonly compositeUniforms = { tColor: textureSlot(), tHaze: { value: this.haze.texture }, sunColor: { value: new Color() } }
  private readonly composite = screenMaterial('volumetric light composite', compositeShader, this.compositeUniforms)

  constructor(private readonly view: FrameView) {
    this.marchUniforms = {
      ...view.uniforms, sunShadow: textureSlot(), sunShadowMatrix: { value: new Matrix4() },
      sunWorld: { value: new Vector3() }, density: { value: densities.on as number },
    }
    this.march = screenMaterial('volumetric light march', marchShader, this.marchUniforms)
  }

  setSize(width: number, height: number) {
    this.haze.setSize(Math.max(1, width >> 1), Math.max(1, height >> 1))
  }

  /** Whether the sun is up and strong enough to light the air. */
  get visible() { return this.view.sunStrength > .01 }

  /** `mist` (0–1) thickens the air with fog and weather. */
  render(gl: WebGLRenderer, level: Exclude<HazeLevel, 'off'>, shadow: SunShadow | null, sunWorld: Vector3, mist: number,
    input: Texture, output: WebGLRenderTarget) {
    const { marchUniforms: uniforms, march } = this
    const shadowed = shadow !== null
    if (shadowed !== 'USE_SUN_SHADOW' in march.defines) {
      march.defines = shadowed ? { USE_SUN_SHADOW: '' } : {}
      march.needsUpdate = true
    }
    uniforms.sunShadow.value = shadow?.map ?? null
    if (shadow) uniforms.sunShadowMatrix.value.copy(shadow.matrix)
    uniforms.sunWorld.value.copy(sunWorld)
    uniforms.density.value = densities[level] * (1 + mist * 3)
    this.painter.draw(gl, march, this.haze)
    this.compositeUniforms.tColor.value = input
    this.compositeUniforms.sunColor.value.copy(this.view.sunColor).multiplyScalar(this.view.sunStrength * 1.2)
    this.painter.draw(gl, this.composite, output)
  }

  dispose() {
    this.haze.dispose()
    this.march.dispose()
    this.composite.dispose()
    this.painter.dispose()
  }
}
