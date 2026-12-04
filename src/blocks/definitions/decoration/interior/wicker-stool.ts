import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'
import { seatShape } from './wooden-seat'

export default new DecorativeBlock(Block.WickerStool, 'Flechthocker', '#c3a36b', {
  category: 'interior', pattern: 'seat', top: 'weave', shape: seatShape, fuel: true, output: 1,
  rest: { kind: 'seat', height: .56 },
  ingredients: [[Block.Leaves, 3], [Item.Rod, 2]],
})
