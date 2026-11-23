import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.DriftPearl, 'Perlennest', '#92d3bf', {
  category: 'shore', pattern: 'shell', solid: false, aquatic: true, harvestByHand: true, drop: Item.BrinePearl,
  shape: [
    [[.13, 0, .15], [.87, .16, .85]], [[.22, .16, .23], [.78, .27, .77]], [[.38, .27, .39], [.62, .49, .62]],
  ],
})
