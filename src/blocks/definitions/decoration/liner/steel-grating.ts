import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.SteelGrating, 'Gitterrost aus Stahl', '#62686c', {
  category: 'metal', pattern: 'lattice', output: 6, ingredients: [[Item.IronIngot, 2], [Item.Rod, 2]],
})
