import { DetailSphere } from 'slop3.js/terrain/detail'
import { Vector3 } from 'three'
import type { Box3 } from 'three'
import { SIZE } from '../world/grid'
import type { Vec3 } from '../world/grid'

/** Feed the same camera and radius to the CPU tests and shader uniforms. */
export class DetailRange extends DetailSphere {
  readonly uniforms = { detailEye: { value: new Vector3() }, detailRadius: { value: 0 } }

  constructor() { super(SIZE) }

  override update(eye: Vec3, radius: number, active = true) {
    const changed = super.update(eye, radius, active)
    this.uniforms.detailRadius.value = radius
    this.uniforms.detailEye.value.set(...eye)
    return changed
  }

  /** Only cull an overview tile on the CPU when the shader would discard every point. */
  containsOverviewInterior(bounds: Box3) {
    const radius = this.uniforms.detailRadius.value
    const blend = radius - Math.min(64, Math.max(12, radius * .28))
    const interior = Math.max(radius * .43, blend - SIZE)
    return this.containsInterior(bounds, interior)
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
