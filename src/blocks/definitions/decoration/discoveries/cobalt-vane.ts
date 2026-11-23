import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.CobaltVane, 'Kobaltfahne', '#7695b8', {
  category: 'ornaments', pattern: 'stormRivets', harvestByHand: true, drop: Item.StormRivet,
  shape: [
    [[.31, 0, .31], [.69, .15, .69]], [[.44, .15, .44], [.56, .97, .56]],
    [[.17, .75, .43], [.81, .87, .56]], [[.63, .60, .42], [.86, .87, .57]],
  ],
})
