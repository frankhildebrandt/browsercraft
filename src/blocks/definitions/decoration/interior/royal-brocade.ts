import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.RoyalBrocade, 'Violetter Hofbrokat', '#864898', {
  category: 'interior', pattern: 'mourningSilk', top: 'weave', fuel: true,
  ingredients: [[Block.CanvasLinen, 2], [Item.Crystal, 1]],
})
