import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.WindAshlar, 'Windkalkquader', '#a6a696', {
  category: 'masonry', pattern: 'ashlar', output: 4, ingredients: [[Block.WindLimestone, 3], [Block.ShellGravel, 1]],
})
