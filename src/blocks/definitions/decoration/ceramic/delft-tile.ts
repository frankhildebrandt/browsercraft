import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.DelftTile, 'Blaue Rosettenfliesen', '#4d648b', {
  category: 'ceramic', pattern: 'rosette', output: 4,
  ingredients: [[Block.Terracotta, 3], [Block.Sand, 1]],
})
