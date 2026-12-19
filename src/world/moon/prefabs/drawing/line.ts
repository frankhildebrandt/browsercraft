import type { Vec3 } from '../../../grid'

/** Visit the cells between two points, moving along one axis at a time so that each cell shares a face with the last. */
export function* line(from: Vec3, to: Vec3): IterableIterator<Vec3> {
  const at: Vec3 = [...from]
  const spans = to.map((v, axis) => Math.abs(v - from[axis]))
  const done = [0, 0, 0]
  yield [...at]
  for (let left = spans[0] + spans[1] + spans[2]; left > 0; left--) {
    const axis = [0, 1, 2].reduce((best, next) => lag(next) < lag(best) ? next : best)
    done[axis]++
    at[axis] += Math.sign(to[axis] - from[axis])
    yield [...at]
  }

  /** How far along the line the next step of an axis falls due; finished axes never do. */
  function lag(axis: number) { return done[axis] < spans[axis] ? (done[axis] + .5) / spans[axis] : Infinity }
}
