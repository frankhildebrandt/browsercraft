import type { Vector3 } from 'three'
import { angleDifference } from 'slop3.js/animation/interpolation'

/** What a name tag covers: its place and size in blocks, measured from the line of its health bar. */
export interface TagBox {
  readonly place: Vector3
  readonly width: number
  readonly above: number
  readonly below: number
  /** The tag of the chosen mob never gives way to another. */
  readonly chosen: boolean
}

/** A tag as the eye sees it: its heading, half its width in radians and its edges as slopes. */
interface SeenTag { readonly heading: number; readonly half: number; readonly low: number; readonly high: number }

/** Free space between two tags as a slope, and the most a tag is lifted, in blocks. */
const GAP = .006
const MOST_LIFT = 2.4

const hides = (a: SeenTag, b: SeenTag) =>
  Math.abs(angleDifference(a.heading, b.heading)) < a.half + b.half && a.low < b.high + GAP && b.low < a.high + GAP

/**
 * How many blocks each of `boxes` has to rise so that no two cover each other for `eye`. The chosen one and those
 * closer to the eye keep their place, the others line up above them.
 */
export function stackTags(boxes: readonly TagBox[], eye: Vector3): number[] {
  const lifts = boxes.map(() => 0), settled: SeenTag[] = []
  const flat = boxes.map(({ place }) => Math.max(.5, Math.hypot(place.x - eye.x, place.z - eye.z)))
  const order = boxes.map((_, index) => index).sort((a, b) => Number(boxes[b].chosen) - Number(boxes[a].chosen) || flat[a] - flat[b])
  for (const index of order) {
    const { place, width, above, below } = boxes[index], away = flat[index]
    const heading = Math.atan2(place.x - eye.x, place.z - eye.z), half = Math.atan(width / 2 / away)
    const seen = (lift: number): SeenTag => ({ heading, half, low: (place.y + lift - below - eye.y) / away, high: (place.y + lift + above - eye.y) / away })
    let tag = seen(0)
    for (const other of [...settled].sort((a, b) => a.low - b.low)) {
      if (!hides(tag, other)) continue
      lifts[index] += (other.high + GAP - tag.low) * away
      tag = seen(lifts[index])
    }
    if (lifts[index] > MOST_LIFT) tag = seen(lifts[index] = MOST_LIFT)
    settled.push(tag)
  }
  return lifts
}
