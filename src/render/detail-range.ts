import { Vector3 } from 'three'
import type { Box3 } from 'three'
import { SIZE } from '../world/grid'
import type { Vec3 } from '../world/grid'

function axisGap(eye: number, min: number, max: number) {
  return Math.max(min - eye, eye - max, 0)
}

/** Select whole sections by the nearest point of their box to the actual render camera. */
export class DetailRange {
  readonly uniforms = { detailEye: { value: new Vector3() }, detailRadius: { value: 0 } }
  private active = false
  private radiusSquared = 0

  update([x, y, z]: Vec3, radius: number, active: boolean) {
    const { detailEye, detailRadius } = this.uniforms
    const eye = detailEye.value
    const changed = active !== this.active || active && (radius !== detailRadius.value || eye.x !== x || eye.y !== y || eye.z !== z)
    this.active = active
    detailRadius.value = radius
    eye.set(x, y, z)
    this.radiusSquared = radius * radius
    return changed
  }

  /** A column outside the horizontal radius cannot have any visible layers. */
  intersectsColumn(x: number, z: number) {
    if (!this.active) return true
    const eye = this.uniforms.detailEye.value
    const dx = axisGap(eye.x, x, x + SIZE)
    const dz = axisGap(eye.z, z, z + SIZE)
    return dx * dx + dz * dz <= this.radiusSquared
  }

  intersects(x: number, y: number, z: number, width = SIZE, height = SIZE, depth = SIZE) {
    if (!this.active) return true
    const eye = this.uniforms.detailEye.value
    const dx = axisGap(eye.x, x, x + width)
    const dy = axisGap(eye.y, y, y + height)
    const dz = axisGap(eye.z, z, z + depth)
    return dx * dx + dy * dy + dz * dz <= this.radiusSquared
  }

  containsCube(x: number, y: number, z: number, size: number) {
    if (!this.active) return true
    const eye = this.uniforms.detailEye.value
    const half = size / 2
    const dx = Math.abs(eye.x - (x + half)) + half
    const dy = Math.abs(eye.y - (y + half)) + half
    const dz = Math.abs(eye.z - (z + half)) + half
    return dx * dx + dy * dy + dz * dz <= this.radiusSquared
  }

  /** Only cull an overview tile on the CPU when the shader would discard every point. */
  containsOverviewInterior({ min, max }: Box3) {
    if (!this.active) return false
    const radius = this.uniforms.detailRadius.value
    const blend = radius - Math.min(64, Math.max(12, radius * .28))
    const interior = Math.max(radius * .43, blend - SIZE)
    const eye = this.uniforms.detailEye.value
    const x = Math.max(Math.abs(min.x - eye.x), Math.abs(max.x - eye.x))
    const y = Math.max(Math.abs(min.y - eye.y), Math.abs(max.y - eye.y))
    const z = Math.max(Math.abs(min.z - eye.z), Math.abs(max.z - eye.z))
    return x * x + y * y + z * z < interior * interior
  }
}

// Match the CPU box test, including negative section coordinates.
export const detailRangeShader = /* glsl */ `
  uniform vec3 detailEye;
  uniform float detailRadius;

  float detailSectionDistanceSquared(vec3 worldPosition) {
    vec3 lo = floor(worldPosition / ${SIZE}.0) * ${SIZE}.0;
    vec3 gap = max(max(lo - detailEye, detailEye - (lo + ${SIZE}.0)), vec3(0.0));
    return dot(gap, gap);
  }

  bool inDetailSection(vec3 worldPosition) {
    return detailSectionDistanceSquared(worldPosition) <= detailRadius * detailRadius;
  }

  float detailBlendStart() {
    return detailRadius - clamp(detailRadius * 0.28, 12.0, 64.0);
  }

  float detailFade(float cameraDistance) {
    return smoothstep(detailBlendStart(), detailRadius, cameraDistance);
  }

  bool inDetailInterior(vec3 worldPosition) {
    float interior = max(detailRadius * 0.43, detailBlendStart() - ${SIZE}.0);
    return detailSectionDistanceSquared(worldPosition) < interior * interior;
  }

  float detailTransitionWeight(float edgeDistance) {
    return 1.0 - smoothstep(0.0, ${2 * SIZE}.0, edgeDistance);
  }
`
