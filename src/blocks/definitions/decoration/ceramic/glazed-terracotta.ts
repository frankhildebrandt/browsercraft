import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.GlazedTerracotta, 'Glasierte Terrakotta', '#3d7e75', {
  category: 'ceramic', pattern: 'glaze', output: 4,
  ingredients: [[Block.Terracotta, 4], [Block.Quartz, 1]],
})
