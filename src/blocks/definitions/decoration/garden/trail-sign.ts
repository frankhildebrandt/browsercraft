import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.TrailSign, 'Wegweiser', '#bc925c', {
  category: 'garden', pattern: 'panel', fuel: true, ingredients: [[Block.Boards, 2], [Item.Rod, 1]],
  shape: [
    [[.42, 0, .42], [.58, .92, .58]],
    [[.04, .48, .41], [.94, .82, .59]],
    [[.91, .55, .41], [1, .75, .59]],
    [[.41, .28, .04], [.59, .57, .96]],
  ],
})
