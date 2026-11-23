import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.StormCopper, 'Sturmkupferblech', '#497987', {
  category: 'metal', pattern: 'stormRivets', output: 4, ingredients: [[Item.CopperIngot, 2], [Item.StormRivet, 1]],
})
