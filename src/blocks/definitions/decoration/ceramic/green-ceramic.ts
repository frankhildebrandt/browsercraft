import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.GreenCeramic, 'Waldgrüne Keramik', '#467c54', {
  category: 'ceramic', pattern: 'glaze', output: 4,
  ingredients: [[Block.Terracotta, 3], [Block.Leaves, 1]],
})
