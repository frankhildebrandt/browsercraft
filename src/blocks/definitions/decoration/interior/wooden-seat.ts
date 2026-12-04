import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'
import type { BoxParts } from '../../../block-geometry'

export const seatShape: BoxParts = [[[.09, 0, .09], [.91, .56, .91]]]

export default new DecorativeBlock(Block.WoodenSeat, 'Sitzblock aus Holz', '#ad7e53', {
  category: 'interior', pattern: 'seat', top: 'panel', shape: seatShape, fuel: true, output: 1,
  rest: { kind: 'seat', height: .56 },
  ingredients: [[Block.Boards, 3], [Item.Rod, 2]],
})
