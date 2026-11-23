import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.WickerStool, 'Flechthocker', '#c3a36b', {
  category: 'interior', pattern: 'seat', top: 'weave', shape: 'seat', fuel: true, output: 1,
  ingredients: [[Block.Leaves, 3], [Item.Rod, 2]],
})
