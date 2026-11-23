import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.CopperPanel, 'Kupferkassette', '#b77b5d', {
  category: 'metal', pattern: 'metal', output: 4,
  ingredients: [[Item.CopperIngot, 1], [Block.Stone, 2]],
})
