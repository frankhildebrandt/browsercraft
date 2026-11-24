import type { Vec3 } from '../../world/grid'
import type { ArchitectureForm } from './architecture-form'
import { boxFaces, transpose, type Box } from '../geometry'

const pane: Box = [[0, 0, .45], [1, 1, .55]]
const panes = [[pane], [transpose(pane)]]
const rim: readonly Box[] = [
  [[0, 0, .43], [1, .065, .57]], [[0, .935, .43], [1, 1, .57]],
  [[0, .065, .43], [.065, .935, .57]], [[.935, .065, .43], [1, .935, .57]],
]

function glassPoint([x, y, z]: Vec3, [u, v, w]: Vec3, axis: number): Vec3 {
  return [x + (axis ? .5 : .06 + .88 * u), y + .06 + .88 * v, z + (axis ? .06 + .88 * w : .5)]
}

export const observationWindow: ArchitectureForm = {
  kind: 'window', states: 2, output: 2, suffix: 'sichtglas',
  boxes: ({ direction }) => panes[direction],
  glass: { frame: [rim, rim.map(transpose)], panes: [boxFaces[3], boxFaces[1]], point: glassPoint },
}
