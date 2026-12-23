import { MathUtils, Vector3 } from 'three'
import type { PerspectiveCamera } from 'three'

/** How high up the view a tag may reach, from the middle (0) to the edge (1); the frames and announcements of a fight are above that. */
const VIEW_LIMIT = .32
/** Share of the body a tag never sinks below, and how much of the way to the eye it is brought forward at most. */
const LOWEST = .5
const MOST_FORWARD = .6

const forward = new Vector3()
const up = new Vector3()
const seen = new Vector3()

/** The height at which something straight above or below `place` reaches the upper limit of the view; endless where it never does. */
export function viewCeiling({ position, quaternion, fov }: PerspectiveCamera, place: Vector3) {
  forward.set(0, 0, -1).applyQuaternion(quaternion)
  up.set(0, 1, 0).applyQuaternion(quaternion)
  seen.subVectors(place, position)
  const slope = VIEW_LIMIT * Math.tan(MathUtils.degToRad(fov / 2))
  const depth = seen.dot(forward), climb = up.y - slope * forward.y
  if (climb <= 0) return Infinity
  const rise = (slope * depth - seen.dot(up)) / climb
  return depth + rise * forward.y > 0 ? place.y + rise : Infinity
}

/**
 * How high above its feet at `place` a body of `height` wears a tag that reaches `above` blocks up and rests at `rest`:
 * lower down when the head is out of view, as with a colossus close by.
 */
export function tagHeight(camera: PerspectiveCamera, place: Vector3, height: number, rest: number, above: number) {
  return Math.min(rest, Math.max(height * LOWEST, viewCeiling(camera, place) - place.y - above))
}

/** Which share of the way from `tag` to the `eye` clears a body of `radius`, so that its own horns and arms do not cover the tag. */
export const clearance = (tag: Vector3, eye: Vector3, radius: number) => Math.min(MOST_FORWARD, radius / Math.max(.01, tag.distanceTo(eye)))
