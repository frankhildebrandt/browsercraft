import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.CutStone, 'Steinziegel', '#869396', {
  category: 'stone', pattern: 'brick', output: 4, ingredients: [[Block.Stone, 4]],
})
