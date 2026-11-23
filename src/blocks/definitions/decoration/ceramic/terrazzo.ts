import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.Terrazzo, 'Bunter Terrazzo', '#c8b6a9', {
  category: 'ceramic', pattern: 'terrazzo', output: 4,
  ingredients: [[Block.Terracotta, 3], [Block.Stone, 1]],
})
