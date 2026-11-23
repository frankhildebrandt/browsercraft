import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.GraphiteClinker, 'Graphitklinker', '#565964', {
  category: 'masonry', pattern: 'brick', output: 4, ingredients: [[Block.BasaltBricks, 4]],
})
