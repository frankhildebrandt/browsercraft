import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.SilverRelief, 'Silberrelief', '#abbbc8', {
  category: 'metal', pattern: 'relief', output: 4,
  ingredients: [[Item.SilverIngot, 1], [Block.Stone, 2]],
})
