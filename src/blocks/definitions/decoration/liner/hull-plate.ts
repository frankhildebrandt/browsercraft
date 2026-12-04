import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.HullPlate, 'Schwarze Rumpfbeplattung', '#24272c', {
  category: 'metal', pattern: 'hullRivets', output: 4, ingredients: [[Item.IronIngot, 2], [Block.Coal, 1]],
})
