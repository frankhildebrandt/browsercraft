import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.OrganFlue, 'Zinnröhre', '#b6b9ad', {
  category: 'metal', pattern: 'polished', build: false, drop: Item.TinIngot,
  shape: [
    [[.26, 0, .26], [.74, 1, .74]], [[.16, 0, .36], [.84, 1, .64]],
    [[.36, 0, .16], [.64, 1, .84]], [[.25, .02, .25], [.75, .1, .75]],
  ],
})
