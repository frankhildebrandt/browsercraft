import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.TinPlate, 'Zinnplatte', '#9daba8', {
  category: 'metal', pattern: 'polished', output: 4,
  ingredients: [[Item.TinIngot, 1], [Block.Stone, 2]],
})
