import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.SteamerTrunk, 'Überseekoffer', '#6f4b2d', {
  category: 'interior', pattern: 'steamerTrunk', shape: [[[.05, 0, .14], [.95, .62, .86]], [[.4, .62, .44], [.6, .68, .56]]],
  fuel: true, ingredients: [[Block.Boards, 2], [Block.CanvasLinen, 1], [Item.CopperIngot, 1]],
})
