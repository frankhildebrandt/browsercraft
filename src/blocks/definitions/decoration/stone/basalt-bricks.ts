import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.BasaltBricks, 'Basaltziegel', '#464451', {
  category: 'stone', pattern: 'brick', output: 4, ingredients: [[Block.Basalt, 4]],
})
