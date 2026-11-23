import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.OchreTile, 'Ockerfliesen', '#bd8a3f', {
  category: 'ceramic', pattern: 'rosette', output: 4,
  ingredients: [[Block.Terracotta, 3], [Block.Sandstone, 1]],
})
