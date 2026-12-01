import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.RoseMarble, 'Rosenmarmor', '#d2a0a2', {
  category: 'stone', pattern: 'polished', ingredients: [[Block.Marble, 3], [Block.RedClay, 1]], output: 4,
})
