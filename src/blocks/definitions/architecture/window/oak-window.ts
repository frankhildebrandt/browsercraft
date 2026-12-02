import { Block } from '../../../../world/block-ids'
import type { Vec3 } from '../../../../world/grid'
import { ArchitecturalBlock, type ArchitectureForm } from '../../../families/architectural-block'
import { boxFaces, transpose, type Box } from '../../../geometry'

const pane: Box = [[0, 0, .42], [1, 1, .58]]
const windows: readonly Box[][] = [[pane], [transpose(pane)]]

const frame: readonly Box[] = [
  [[0, 0, .42], [1, .1, .58]], [[0, .90, .42], [1, 1, .58]],
  [[0, .1, .42], [.10, .90, .58]], [[.90, .1, .42], [1, .90, .58]],
  [[.473, .1, .445], [.527, .9, .555]], [[.10, .475, .445], [.473, .525, .555]],
  [[.527, .475, .445], [.90, .525, .555]],
]
function windowGlassPoint([x, y, z]: Vec3, [vx, vy, vz]: Vec3, direction: number): Vec3 {
  return [x + (direction ? .5 : .086 + vx * .828), y + .086 + vy * .828,
    z + (direction ? .086 + vz * .828 : .5)]
}

export const windowForm = {
  kind: 'window', states: 2, output: 2, suffix: 'fenster',
  boxes: ({ direction }) => windows[direction],
  glass: { frame: [frame, frame.map(transpose)], panes: [boxFaces[3], boxFaces[1]], point: windowGlassPoint },
} satisfies ArchitectureForm

/** Leave each pane undivided so several colors can form a larger stained-glass motif. */
export const leadedPaneForm: ArchitectureForm = {
  ...windowForm,
  glass: { ...windowForm.glass, frame: windowForm.glass.frame.map(boxes => boxes.slice(0, 4)) },
}

export default new ArchitecturalBlock(Block.OakWindow, 'Eichenfenster', '#a36f42', windowForm, Block.Boards, {
  wood: true, tint: 0xb7e4ef,
})
