import type { BoxParts } from '../block-geometry'
import type { Box } from '../geometry'

/** Slice one diagonal track panel at the voxel boundary; both halves end flush with straight rails. */
export function panel(facing: number, half: number): BoxParts {
  const boxes: Box[] = []
  function strip(x: number, width: number, y: number, height: number, z: number, length: number) {
    const left = Math.max(0, x - half), right = Math.min(1, x + width - half)
    if (left >= right) return
    let box: Box = [[left, y, z], [right, y + height, z + length]]
    for (let turn = 0; turn < facing; turn++) {
      const [a, b] = box
      box = [[1 - b[2], a[1], a[0]], [1 - a[2], b[1], b[0]]]
    }
    boxes.push(box)
  }
  for (let step = 0; step < 12; step++) {
    const z = step / 12, shift = 1 - (step + .5) / 12
    for (const rail of [.19, .74]) strip(rail + shift - .035, .14, .06, .06, z, 1 / 12)
    if (step === 3 || step === 9) strip(.08 + shift, .84, 0, .065, z, .13)
  }
  return [boxes[0], ...boxes.slice(1)]
}
