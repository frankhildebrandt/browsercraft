import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.SunstoneBrick, 'Sonnenziegel', '#b78353', {
  category: 'masonry', pattern: 'sunCourse', output: 4, ingredients: [[Block.Sandstone, 3], [Block.Terracotta, 1]],
})
