import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.FjordStonework, 'Fjordquader', '#7d7a6e', {
  category: 'masonry', pattern: 'ashlar', output: 4, ingredients: [[Block.FjordGneiss, 4]],
})
