import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.MarketScale, 'Handelswaage', '#b88b56', {
  category: 'metal', pattern: 'metal', station: 'market',
  shape: [
    [[.1, 0, .13], [.9, .16, .87]], [[.4, .16, .39], [.6, .9, .61]],
    [[.09, .71, .45], [.91, .8, .55]], [[.17, .32, .48], [.21, .73, .52]],
    [[.79, .39, .48], [.83, .74, .52]], [[.025, .29, .3], [.355, .36, .7]],
    [[.645, .36, .3], [.975, .43, .7]],
  ],
  ingredients: [[Item.CopperIngot, 3], [Block.CutStone, 1]],
})
