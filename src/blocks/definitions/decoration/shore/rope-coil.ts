import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.RopeCoil, 'Taurolle', '#a28151', {
  category: 'shore', pattern: 'rope', solid: false, fuel: true, output: 2,
  shape: [
    [[.12, 0, .18], [.88, .10, .82]],
    [[.21, .10, .22], [.79, .22, .78]],
    [[.32, .22, .33], [.68, .30, .67]],
  ],
  ingredients: [[Block.Reeds, 2], [Item.Rod, 1]],
})
