import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.Rimeglass, 'Runeneis', '#3aa7c1', {
  category: 'stone', pattern: 'rimePrism', output: 4,
  ingredients: [[Block.Ice, 3], [Item.Crystal, 1]],
})
