import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.CoralCeramic, 'Korallenrote Keramik', '#b65458', {
  category: 'ceramic', pattern: 'glaze', output: 4,
  ingredients: [[Block.Terracotta, 3], [Block.RedClay, 1]],
})
