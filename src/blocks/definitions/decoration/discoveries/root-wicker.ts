import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.RootWicker, 'Wurzelgeflecht', '#805047', {
  category: 'wood', pattern: 'rootBraid', fuel: true, output: 3, ingredients: [[Block.RootLoam, 1], [Item.Rod, 3]],
})
