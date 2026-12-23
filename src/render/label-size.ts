import type { Sprite, Vector3 } from 'three'

/** Closer than this many blocks a label shrinks, so that it covers no more of the view than from there. */
export const LABEL_NEAR = 3.5

/** Size the `label` over a figure in the scene for the `eye`: full from `LABEL_NEAR` on, and the same on the screen closer by. */
export function sizeLabel(label: Sprite, eye: Vector3) {
  const full: Vector3 = label.userData.fullSize ??= label.scale.clone()
  const { x, y, z } = label.parent!.position
  const distance = Math.hypot(x - eye.x, y + label.position.y - eye.y, z - eye.z)
  label.scale.copy(full).multiplyScalar(Math.min(1, distance / LABEL_NEAR))
}
