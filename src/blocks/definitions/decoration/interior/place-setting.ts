import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.PlaceSetting, 'Festgedeck aus Zinn', '#c4c7c9', {
  category: 'interior', pattern: 'polished', harvestByHand: true,
  shape: [
    [[.12, 0, .12], [.66, .05, .7]],
    [[.73, 0, .6], [.91, .04, .78]], [[.79, .04, .66], [.85, .19, .72]],
    [[.71, .19, .58], [.93, .35, .8]], [[.71, .35, .58], [.75, .4, .8]],
    [[.89, .35, .58], [.93, .4, .8]], [[.75, .35, .58], [.89, .4, .62]], [[.75, .35, .76], [.89, .4, .8]],
  ],
  ingredients: [[Item.TinIngot, 1]],
})
