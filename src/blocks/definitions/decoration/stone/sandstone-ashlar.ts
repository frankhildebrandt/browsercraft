import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.SandstoneAshlar, 'Heller Sandsteinquader', '#d8ba80', {
  category: 'masonry', pattern: 'ashlar', output: 4, ingredients: [[Block.Sandstone, 4]],
})
