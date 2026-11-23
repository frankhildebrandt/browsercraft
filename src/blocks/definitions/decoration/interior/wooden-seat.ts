import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.WoodenSeat, 'Sitzblock aus Holz', '#ad7e53', {
  category: 'interior', pattern: 'seat', top: 'panel', shape: 'seat', fuel: true, output: 1,
  ingredients: [[Block.Boards, 3], [Item.Rod, 2]],
})
