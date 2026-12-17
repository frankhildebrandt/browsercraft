import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.AnchorChain, 'Ankerkette', '#3b3d41', {
  category: 'metal', pattern: 'chain', occludes: false, aquatic: true, output: 4, ingredients: [[Item.IronIngot, 2]],
})
