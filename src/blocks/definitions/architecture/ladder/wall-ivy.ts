import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock, type ArchitectureForm } from '../../../families/architectural-block'
import type { Box } from '../../../geometry'
import { atWall, ladderForm } from './oak-ladder'

const vines: readonly Box[] = [
  [[.27, 0, .94], [.34, .45, 1]],
  [[.30, .33, .93], [.53, .43, .99]],
  [[.47, .36, .91], [.55, .82, .99]],
  [[.50, .71, .94], [.74, .81, 1]],
  [[.66, .76, .95], [.73, 1, 1]],
  [[.64, 0, .94], [.72, .24, 1]],
  [[.16, .07, .86], [.43, .23, .96]],
  [[.58, .15, .91], [.85, .32, .99]],
  [[.28, .44, .89], [.52, .61, .98]],
  [[.54, .51, .88], [.80, .69, .98]],
  [[.36, .80, .90], [.57, .97, .99]],
  [[.63, .86, .86], [.88, 1, .97]],
]
const faces = Array.from({ length: 4 }, (_, direction) => vines.map(box => atWall(box, direction)))

const ivy: ArchitectureForm = {
  ...ladderForm, output: 2, suffix: 'Efeuranke',
  boxes: (state, connections, mesh) => mesh ? faces[state.direction] : ladderForm.boxes(state, connections, mesh),
}

export default new ArchitecturalBlock(Block.WallIvy, 'Kletterefeu', '#52794a', ivy, Block.Moss)
