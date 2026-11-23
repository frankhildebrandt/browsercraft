import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'
import { carpetShape } from './red-carpet'

export default new DecorativeBlock(Block.MossCarpet, 'Grüne Flechtmatte', '#6e8251', {
  category: 'interior', pattern: 'rug', shape: carpetShape, solid: false, fuel: true, output: 3,
  ingredients: [[Block.Leaves, 2], [Block.Moss, 1]],
})
