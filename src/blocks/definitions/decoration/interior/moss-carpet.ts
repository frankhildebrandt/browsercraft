import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.MossCarpet, 'Grüne Flechtmatte', '#6e8251', {
  category: 'interior', pattern: 'rug', shape: 'carpet', fuel: true, output: 3,
  ingredients: [[Block.Leaves, 2], [Block.Moss, 1]],
})
