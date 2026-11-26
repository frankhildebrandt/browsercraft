import { Color, Matrix4, Vector2, Vector3 } from 'three'
import type { PerspectiveCamera, Texture } from 'three'
import { textureSlot } from './screen-pass'

/** The sun as the post passes see it. `strength` fades shafts and contact shadows with daylight and cloud cover. */
export interface PostSun {
  direction: Vector3
  color: Color
  strength: number
}

/** GLSL helpers that turn the scene depth texture back into view-space positions. */
export const viewDepthShader = /* glsl */ `
  #include <packing>
  uniform highp sampler2D tDepth;
  uniform float cameraNear;
  uniform float cameraFar;
  uniform mat4 cameraProjection;
  uniform mat4 cameraProjectionInverse;
  uniform vec2 resolution;

  float sceneDepth(vec2 uv) { return textureLod(tDepth, uv, 0.0).x; }
  float viewDistance(float depth) { return -perspectiveDepthToViewZ(depth, cameraNear, cameraFar); }
  vec3 viewPosition(vec2 uv, float depth) {
    vec4 view = cameraProjectionInverse * vec4(vec3(uv, depth) * 2.0 - 1.0, 1.0);
    return view.xyz / view.w;
  }
  vec2 projectView(vec3 position) {
    vec4 clip = cameraProjection * vec4(position, 1.0);
    return clip.xy / clip.w * 0.5 + 0.5;
  }
`

/** Shared per-frame camera, depth and sun uniforms for every post pass. */
export class FrameView {
  readonly uniforms = {
    tDepth: textureSlot(),
    cameraNear: { value: .1 },
    cameraFar: { value: 1000 },
    cameraProjection: { value: new Matrix4() },
    cameraProjectionInverse: { value: new Matrix4() },
    resolution: { value: new Vector2(1, 1) },
  }
  /** Sun direction in view space. */
  readonly sunView = new Vector3()
  /** Sun position in screen UV (xy) and whether it lies in front of the camera (z = 1). */
  readonly sunScreen = new Vector3()
  readonly sunColor = new Color()
  sunStrength = 0
  private readonly clip = new Vector3()

  update(camera: PerspectiveCamera, depth: Texture, width: number, height: number, sun: PostSun) {
    const { uniforms } = this
    uniforms.tDepth.value = depth
    uniforms.cameraNear.value = camera.near
    uniforms.cameraFar.value = camera.far
    uniforms.cameraProjection.value.copy(camera.projectionMatrix)
    uniforms.cameraProjectionInverse.value.copy(camera.projectionMatrixInverse)
    uniforms.resolution.value.set(width, height)
    this.sunView.copy(sun.direction).transformDirection(camera.matrixWorldInverse)
    this.clip.copy(camera.position).addScaledVector(sun.direction, camera.far * .5).project(camera)
    this.sunScreen.set(this.clip.x * .5 + .5, this.clip.y * .5 + .5, this.sunView.z < 0 ? 1 : 0)
    this.sunColor.copy(sun.color)
    this.sunStrength = sun.strength
  }
}
