import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.IvoryTile, 'Elfenbeinfliesen', '#ded1aa', {
  category: 'ceramic', pattern: 'tiles', output: 4,
  ingredients: [[Block.Terracotta, 3], [Block.Chalk, 1]],
})
