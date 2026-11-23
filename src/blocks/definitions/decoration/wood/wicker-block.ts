import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.WickerBlock, 'Weidengeflecht', '#c2a270', {
  category: 'wood', pattern: 'weave', fuel: true, output: 4,
  ingredients: [[Block.WillowLeaves, 3], [Item.Rod, 1]],
})
