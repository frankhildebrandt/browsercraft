import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.EngineCasting, 'Maschinengrauer Gussblock', '#71807c', {
  category: 'metal', pattern: 'metal', output: 4, ingredients: [[Item.IronIngot, 2], [Item.TinIngot, 1]],
})
