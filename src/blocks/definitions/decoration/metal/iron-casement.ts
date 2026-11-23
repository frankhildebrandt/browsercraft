import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.IronCasement, 'Eisenkassette', '#818c94', {
  category: 'metal', pattern: 'metal', output: 4,
  ingredients: [[Item.IronIngot, 1], [Block.Stone, 2]],
})
