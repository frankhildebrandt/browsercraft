import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock, type ArchitectureForm } from '../../../families/architectural-block'
import { transpose, type Box } from '../../../geometry'
import { windowForm } from './oak-window'

// Two boarded leaves flank a small four-light casement. The rails stand proud of the boards.
const frame: Box[] = [
  [[0, 0, .35], [1, .075, .65]], [[0, .93, .38], [1, 1, .62]],
  [[.21, .075, .42], [.26, .93, .58]], [[.74, .075, .42], [.79, .93, .58]],
  [[.48, .075, .46], [.52, .93, .54]], [[.26, .49, .46], [.74, .53, .54]],
]
for (const x of [0, .79]) {
  frame.push([[x, .10, .40], [x + .21, .91, .60]])
  for (const y of [.23, .72]) frame.push([[x, y, .38], [x + .21, y + .05, .62]])
}
const bounds: Box = [[0, 0, .35], [1, 1, .65]]
const panes = [[bounds], [transpose(bounds)]]
const shutterWindow: ArchitectureForm = {
  ...windowForm,
  glass: { ...windowForm.glass, frame: [frame, frame.map(transpose)] },
  boxes: ({ direction }) => panes[direction],
}

export default new ArchitecturalBlock(Block.AlpineShutterWindow, 'Sennenfenster mit grünen Läden', '#819978',
  shutterWindow, Block.SagePanel, { wood: true, tint: 0xc3e1df })
