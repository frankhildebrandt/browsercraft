import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.CopperLantern, 'Kupferlaterne', '#a66f43', {
  category: 'light', pattern: 'lantern', top: 'metal', shape: 'lantern', output: 2,
  ingredients: [[Item.CopperIngot, 1], [Block.Glow, 1]],
})
