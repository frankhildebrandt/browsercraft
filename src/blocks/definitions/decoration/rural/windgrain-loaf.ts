import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.WindgrainLoaf, 'Windkornlaib', '#b57536', {
  category: 'rural', pattern: 'breadCrust', harvestByHand: true, solid: false,
  recipeStation: 'furnace', ingredients: [[Item.WindgrainFlour, 2], [Block.Coal, 1]],
  shape: [
    [[.16, 0, .24], [.84, .19, .76]],
    [[.24, .19, .3], [.76, .29, .7]],
    [[.33, .29, .36], [.67, .34, .64]],
  ],
})
