import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.BrassPanel, 'Messingornament', '#b9934c', {
  category: 'metal', pattern: 'relief', output: 4,
  ingredients: [[Item.CopperIngot, 1], [Item.TinIngot, 1]],
})
