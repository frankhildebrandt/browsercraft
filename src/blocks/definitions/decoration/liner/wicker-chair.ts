import { Block, Item } from '../../../../world/block-ids'
import { FacingFurniture } from '../../../families/facing-furniture'

export default new FacingFurniture(Block.WickerChair, 'Korbsessel', '#c9ab72', {
  category: 'interior', pattern: 'weave', fuel: true, rest: { kind: 'seat', height: .42, yaw: 0 },
  shape: [[[.14, 0, .14], [.86, .42, .86]], [[.14, .42, .72], [.86, .98, .86]], [[.14, .42, .14], [.26, .66, .72]], [[.74, .42, .14], [.86, .66, .72]]],
  ingredients: [[Block.WickerBlock, 1], [Item.Rod, 2]],
})
