import type { Vec3 } from '../../world/grid'
import type { BoxParts } from '../block-geometry'
import type { Box } from '../geometry'

/** Rotate an offset authored in a prefab's local frame by the prefab's clockwise quarter turns. */
export function turnedOffset([x, y, z]: Vec3, turns: number): Vec3 {
  switch (turns & 3) {
    case 1: return [-z, y, x]
    case 2: return [-x, y, -z]
    case 3: return [z, y, -x]
    default: return [x, y, z]
  }
}

/** Rotate a box inside its cell so that a shape drawn for bearing 0 follows its prefab. */
export function turnedBox([[x0, y0, z0], [x1, y1, z1]]: Box, turns: number): Box {
  switch (turns & 3) {
    case 1: return [[1 - z1, y0, x0], [1 - z0, y1, x1]]
    case 2: return [[1 - x1, y0, 1 - z1], [1 - x0, y1, 1 - z0]]
    case 3: return [[z0, y0, 1 - x1], [z1, y1, 1 - x0]]
    default: return [[x0, y0, z0], [x1, y1, z1]]
  }
}

export function turnedParts(parts: BoxParts, turns: number): BoxParts {
  const [first, ...rest] = parts
  return [turnedBox(first, turns), ...rest.map(box => turnedBox(box, turns))]
}
