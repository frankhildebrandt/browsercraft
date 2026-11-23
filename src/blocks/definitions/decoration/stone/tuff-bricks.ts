import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.TuffBricks, 'Tuffziegel', '#907e68', {
  category: 'stone', pattern: 'brick', output: 4, ingredients: [[Block.Tuff, 4]],
})
