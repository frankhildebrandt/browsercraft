import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.BlueCeramic, 'Kobaltblaue Keramik', '#325a9e', {
  category: 'ceramic', pattern: 'glaze', output: 4,
  ingredients: [[Block.Terracotta, 3], [Block.BlueSlate, 1]],
})
