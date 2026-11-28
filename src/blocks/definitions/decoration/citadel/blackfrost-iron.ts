import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.BlackfrostIron, 'Schwarzreifpanzer', '#294451', {
  category: 'metal', pattern: 'blackfrostPlate', output: 4,
  ingredients: [[Block.BlueSlate, 3], [Item.IronIngot, 1]],
})
