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
  uniform mat4 cameraWorld;
  uniform mat4 previousViewProjection;
  uniform float previousValid;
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
  /**
   * Where a view-space point of this frame appeared on screen in the previous frame, or (-1, -1) when it lay at or
   * behind the previous camera plane, where the division would overflow.
   */
  vec2 previousUv(vec3 position) {
    vec4 clip = previousViewProjection * cameraWorld * vec4(position, 1.0);
    return clip.w > 1e-4 ? clip.xy / clip.w * 0.5 + 0.5 : vec2(-1.0);
  }
  /** Normalize, or return the view direction for degenerate vectors instead of NaN. */
  vec3 safeNormalize(vec3 vector) {
    float size = length(vector);
    return size > 1e-8 ? vector / size : vec3(0.0, 0.0, 1.0);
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
    cameraWorld: { value: new Matrix4() },
    previousViewProjection: { value: new Matrix4() },
    previousValid: { value: 0 },
    resolution: { value: new Vector2(1, 1) },
    noiseFrame: { value: 0 },
  }
  /** Sun direction in view space. */
  readonly sunView = new Vector3()
  /** Sun position in screen UV (xy) and whether it lies in front of the camera (z = 1). */
  readonly sunScreen = new Vector3()
  readonly sunColor = new Color()
  sunStrength = 0
  /** Seconds since the previous frame; 0 for still frames and after a reset. */
  elapsed = 0
  /** Whether temporal antialiasing averages frames, so screen noise may change from frame to frame. */
  temporal = false
  private readonly clip = new Vector3()
  private readonly viewProjection = new Matrix4()
  private hasPrevious = false
  private time = 0

  /** Forget the previous frame, for example after a resize or a camera cut. */
  reset() { this.hasPrevious = false }

  update(camera: PerspectiveCamera, depth: Texture, width: number, height: number, sun: PostSun, time: number) {
    const { uniforms } = this
    uniforms.previousViewProjection.value.copy(this.viewProjection)
    uniforms.previousValid.value = this.hasPrevious ? 1 : 0
    this.elapsed = this.hasPrevious ? Math.max(0, time - this.time) : 0
    this.time = time
    this.viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    this.hasPrevious = true
    uniforms.cameraWorld.value.copy(camera.matrixWorld)
    uniforms.noiseFrame.value = this.temporal ? (uniforms.noiseFrame.value + 1) % 64 : 0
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
